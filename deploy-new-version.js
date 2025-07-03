#!/usr/bin/env node

// Script to update version, commit to Git, and deploy to Firebase
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to execute command and show output
function runCommand(command, description) {
  console.log(`\n🚀 ${description}...`);
  try {
    execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    console.error(`❌ Failed: ${description}`);
    console.error(error.message);
    return false;
  }
}

// Function to execute command and return output
function runCommandWithOutput(command) {
  try {
    return execSync(command, { encoding: 'utf8' }).trim();
  } catch (error) {
    return null;
  }
}

// Function to increment version
function incrementVersion(version, type = 'patch') {
  const [major, minor, patch] = version.split('.').map(Number);
  
  switch (type) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
    default:
      return `${major}.${minor}.${patch + 1}`;
  }
}

// Get version increment type from command line argument
const versionType = process.argv[2] || 'patch';
if (!['major', 'minor', 'patch'].includes(versionType)) {
  console.error('Invalid version type. Use: major, minor, or patch');
  process.exit(1);
}

// Check for uncommitted changes
const gitStatus = runCommandWithOutput('git status --porcelain');
if (gitStatus) {
  console.log('\n⚠️  You have uncommitted changes. Committing them before deployment...\n');
  runCommand('git add .', 'Staging all changes');
  runCommand('git commit -m "chore: prepare for deployment"', 'Committing changes');
}

// Read current version from package.json
const packageJsonPath = path.join(__dirname, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const currentVersion = packageJson.version;

// Calculate new version
const newVersion = incrementVersion(currentVersion, versionType);

console.log(`📦 Current version: ${currentVersion}`);
console.log(`📈 New version: ${newVersion}`);

// Update package.json
packageJson.version = newVersion;
fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');

// Update version.js
const versionFilePath = path.join(__dirname, 'src', 'version.js');
const versionContent = fs.readFileSync(versionFilePath, 'utf8');

// Get today's date
const today = new Date().toISOString().split('T')[0];

// Get commit messages since last version
const lastTag = runCommandWithOutput('git describe --tags --abbrev=0') || 'HEAD';
const commitMessages = runCommandWithOutput(`git log ${lastTag}..HEAD --pretty=format:"- %s"`);
const changes = commitMessages ? commitMessages.split('\n').filter(msg => !msg.includes('chore:')) : ['Auto-deployed version'];

// Prepare new version entry with actual changes
const changesList = changes.map(change => `      '${change.replace(/'/g, "\\'")}'`).join(',\n');
const newVersionEntry = `  {
    version: '${newVersion}',
    date: '${today}',
    changes: [
${changesList}
    ]
  }`;

// Update APP_VERSION
let updatedContent = versionContent.replace(
  /export const APP_VERSION = '[\d.]+'/,
  `export const APP_VERSION = '${newVersion}'`
);

// Add new version to history
updatedContent = updatedContent.replace(
  /export const VERSION_HISTORY = \[/,
  `export const VERSION_HISTORY = [\n${newVersionEntry},`
);

// Write updated version.js
fs.writeFileSync(versionFilePath, updatedContent);

// Update CHANGELOG.md
const changelogPath = path.join(__dirname, 'CHANGELOG.md');
if (fs.existsSync(changelogPath)) {
  let changelogContent = fs.readFileSync(changelogPath, 'utf8');
  
  // Prepare new changelog entry
  const versionTypeLabel = versionType.charAt(0).toUpperCase() + versionType.slice(1);
  const changelogEntry = `\n## [${newVersion}] - ${today}\n\n### ${versionTypeLabel}\n${changes.join('\n')}\n`;
  
  // Insert after the header
  changelogContent = changelogContent.replace(
    /(and this project adheres to \[Semantic Versioning\].*?\n)/s,
    `$1${changelogEntry}`
  );
  
  fs.writeFileSync(changelogPath, changelogContent);
}

console.log('✅ Version files updated');

// Commit version changes
if (!runCommand('git add package.json src/version.js CHANGELOG.md', 'Staging version changes')) {
  process.exit(1);
}

const commitMessage = `${versionType === 'patch' ? 'fix' : versionType === 'minor' ? 'feat' : 'breaking'}: release version ${newVersion}`;
if (!runCommand(`git commit -m "${commitMessage}"`, 'Committing version update')) {
  process.exit(1);
}

// Create Git tag
if (!runCommand(`git tag -a v${newVersion} -m "Release version ${newVersion}"`, 'Creating Git tag')) {
  process.exit(1);
}

// Build the project
if (!runCommand('npm run build', 'Building project')) {
  process.exit(1);
}

// Deploy to Firebase
if (!runCommand('firebase deploy --only hosting', 'Deploying to Firebase')) {
  process.exit(1);
}

// Push to GitHub
console.log('\n📤 Pushing to GitHub...');
if (!runCommand('git push origin main', 'Pushing commits')) {
  console.warn('⚠️  Could not push commits. You may need to push manually.');
}

if (!runCommand('git push origin --tags', 'Pushing tags')) {
  console.warn('⚠️  Could not push tags. You may need to push manually.');
}

console.log(`\n✨ Successfully deployed version ${newVersion}!`);
console.log(`🌐 Live at: https://cardestroyer-a61d1.web.app`);
console.log(`🏷️  Git tag: v${newVersion}`);
console.log(`\n📋 To rollback to previous version:`);
console.log(`   git checkout v${currentVersion}`);
console.log(`   npm run build`);
console.log(`   firebase deploy --only hosting`);