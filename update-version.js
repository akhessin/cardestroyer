#!/usr/bin/env node

// Script to update version before deployment
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read current version file
const versionFilePath = path.join(__dirname, 'src', 'version.js');
const versionContent = fs.readFileSync(versionFilePath, 'utf8');

// Extract current version
const versionMatch = versionContent.match(/export const APP_VERSION = '(\d+\.\d+\.\d+)'/);
if (!versionMatch) {
  console.error('Could not find APP_VERSION in version.js');
  process.exit(1);
}

const currentVersion = versionMatch[1];
const [major, minor, patch] = currentVersion.split('.').map(Number);

// Increment patch version by default
const newVersion = `${major}.${minor}.${patch + 1}`;

// Get today's date
const today = new Date().toISOString().split('T')[0];

// Prepare new version entry
const newVersionEntry = `  {
    version: '${newVersion}',
    date: '${today}',
    changes: [
      // Add your changes here
    ]
  }`;

// Update version file
let updatedContent = versionContent.replace(
  /export const APP_VERSION = '[\d.]+'/,
  `export const APP_VERSION = '${newVersion}'`
);

// Add new version to history
updatedContent = updatedContent.replace(
  /export const VERSION_HISTORY = \[/,
  `export const VERSION_HISTORY = [\n${newVersionEntry},`
);

// Write updated content
fs.writeFileSync(versionFilePath, updatedContent);

console.log(`✅ Version updated from ${currentVersion} to ${newVersion}`);
console.log(`📝 Please update the changes array in src/version.js before deploying`);