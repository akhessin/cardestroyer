#!/usr/bin/env node

// Script to validate that all translations are complete and consistent
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localesDir = path.join(__dirname, '..', 'locales');
const languages = ['de', 'en', 'fr', 'es', 'it', 'pt', 'el', 'ro', 'zh', 'ja'];

// Load all translation files
const translations = {};
const missingKeys = {};
const extraKeys = {};

languages.forEach(lang => {
  const filePath = path.join(localesDir, `${lang}.json`);
  try {
    translations[lang] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    missingKeys[lang] = [];
    extraKeys[lang] = [];
  } catch (error) {
    console.error(`Error loading ${lang}.json:`, error.message);
  }
});

// Get all keys from a nested object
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

// Get all unique keys from all languages
const allKeysSet = new Set();
Object.values(translations).forEach(trans => {
  getAllKeys(trans).forEach(key => allKeysSet.add(key));
});
const allKeys = Array.from(allKeysSet).sort();

// Check each language for missing keys
Object.entries(translations).forEach(([lang, trans]) => {
  const langKeys = new Set(getAllKeys(trans));
  
  // Find missing keys
  allKeys.forEach(key => {
    if (!langKeys.has(key)) {
      missingKeys[lang].push(key);
    }
  });
  
  // Find extra keys (keys that exist in this language but not in others)
  langKeys.forEach(key => {
    if (!allKeys.includes(key)) {
      extraKeys[lang].push(key);
    }
  });
});

// Generate report
console.log('=== Translation Validation Report ===\n');

let hasIssues = false;

// Report missing keys
Object.entries(missingKeys).forEach(([lang, keys]) => {
  if (keys.length > 0) {
    hasIssues = true;
    console.log(`❌ ${lang.toUpperCase()} - Missing ${keys.length} keys:`);
    keys.forEach(key => console.log(`   - ${key}`));
    console.log();
  } else {
    console.log(`✅ ${lang.toUpperCase()} - All keys present`);
  }
});

console.log('\n=== Summary ===');
console.log(`Total unique keys: ${allKeys.length}`);
console.log(`Languages checked: ${languages.length}`);

if (!hasIssues) {
  console.log('\n✅ All translations are complete!');
} else {
  console.log('\n❌ Some translations are missing. Please update the translation files.');
}

// Save detailed report
const reportPath = path.join(__dirname, 'translation-report.json');
const report = {
  timestamp: new Date().toISOString(),
  totalKeys: allKeys.length,
  languages: languages,
  missingKeys: missingKeys,
  extraKeys: extraKeys,
  allKeys: allKeys
};

fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\nDetailed report saved to: ${reportPath}`);