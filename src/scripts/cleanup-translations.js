#!/usr/bin/env node

// Script to remove unused translation keys
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..');
const localesDir = path.join(srcDir, 'locales');

// Find all translation keys used in the codebase
const usedKeys = new Set();

// Patterns to find translation usage
const patterns = [
  /\bt\s*\(\s*['"`]([^'"`]+)['"`]/g,  // t('key') or t("key") or t(`key`)
  /\{t\s*\(\s*['"`]([^'"`]+)['"`]/g,  // {t('key')}
];

// File extensions to check
const checkExtensions = ['.jsx', '.js'];

// Find all JS/JSX files
function findFiles(dir, files = []) {
  const items = fs.readdirSync(dir);
  
  items.forEach(item => {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      if (!['node_modules', 'dist', 'build', '.git', 'locales', 'scripts'].includes(item)) {
        findFiles(fullPath, files);
      }
    } else if (checkExtensions.some(ext => item.endsWith(ext))) {
      files.push(fullPath);
    }
  });
  
  return files;
}

// Extract used keys from a file
function extractUsedKeys(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  patterns.forEach(pattern => {
    const matches = content.matchAll(pattern);
    for (const match of matches) {
      usedKeys.add(match[1]);
    }
  });
}

// Get all keys from translation object
function getAllKeys(obj, prefix = '') {
  let keys = [];
  for (const key in obj) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      keys = keys.concat(getAllKeys(obj[key], fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

// Remove unused keys from translation object
function removeUnusedKeys(obj, prefix = '') {
  const cleaned = {};
  
  for (const key in obj) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      const cleanedNested = removeUnusedKeys(obj[key], fullKey);
      if (Object.keys(cleanedNested).length > 0) {
        cleaned[key] = cleanedNested;
      }
    } else {
      if (usedKeys.has(fullKey)) {
        cleaned[key] = obj[key];
      }
    }
  }
  
  return cleaned;
}

// Main execution
console.log('🔍 Finding used translation keys...\n');

const files = findFiles(srcDir);
files.forEach(file => extractUsedKeys(file));

console.log(`Found ${usedKeys.size} used translation keys\n`);

// Process each language file
const languages = fs.readdirSync(localesDir)
  .filter(file => file.endsWith('.json'))
  .map(file => file.replace('.json', ''));

const removedKeys = {};

languages.forEach(lang => {
  const filePath = path.join(localesDir, `${lang}.json`);
  const translations = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  // Get all keys before cleaning
  const allKeysBefore = getAllKeys(translations);
  
  // Clean unused keys
  const cleaned = removeUnusedKeys(translations);
  
  // Get all keys after cleaning
  const allKeysAfter = getAllKeys(cleaned);
  
  // Find removed keys
  const removed = allKeysBefore.filter(key => !allKeysAfter.includes(key));
  removedKeys[lang] = removed;
  
  if (removed.length > 0) {
    // Create backup
    const backupPath = filePath + '.backup';
    fs.writeFileSync(backupPath, JSON.stringify(translations, null, 2));
    
    // Save cleaned version
    fs.writeFileSync(filePath, JSON.stringify(cleaned, null, 2));
    
    console.log(`✅ ${lang}: Removed ${removed.length} unused keys (backup saved)`);
  } else {
    console.log(`✅ ${lang}: No unused keys found`);
  }
});

// Save report
const reportPath = path.join(__dirname, 'cleanup-report.json');
const report = {
  timestamp: new Date().toISOString(),
  usedKeys: Array.from(usedKeys).sort(),
  removedKeys: removedKeys
};

fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\nCleanup report saved to: ${reportPath}`);

// Important note
console.log('\n⚠️  Important: This cleanup is based on static analysis.');
console.log('Some dynamically constructed keys might have been removed.');
console.log('Please test the application thoroughly after cleanup.');