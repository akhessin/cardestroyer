#!/usr/bin/env node

// Script to detect untranslated strings in the codebase
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..');
const localesDir = path.join(srcDir, 'locales');

// Load the base translation file (German)
const baseTranslations = JSON.parse(fs.readFileSync(path.join(localesDir, 'de.json'), 'utf8'));

// Get all translation values
function getAllValues(obj, values = []) {
  for (const key in obj) {
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      getAllValues(obj[key], values);
    } else {
      values.push(obj[key]);
    }
  }
  return values;
}

const translatedStrings = new Set(getAllValues(baseTranslations));

// Patterns to find hardcoded strings
const stringPatterns = [
  />([^<>{}\n]+)</g,  // Text in JSX
  /'([^']+)'/g,       // Single quotes
  /"([^"]+)"/g,       // Double quotes
  /`([^`]+)`/g,       // Template literals
];

// Patterns to skip
const skipPatterns = [
  /^[A-Z_]+$/,                    // Constants
  /^[\d\s\.\-\+\*\/\(\)]+$/,     // Numbers
  /^https?:\/\//,                // URLs
  /^[a-z0-9\-_]+$/,               // IDs
  /^\s*$/,                        // Empty
  /^(px|rem|em|vh|vw|%)$/,        // CSS units
  /^#[0-9A-Fa-f]{3,6}$/,          // Hex colors
  /^rgb/,                         // RGB colors
  /^[\.\/]/,                      // File paths
  /^\{.*\}$/,                     // Template expressions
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
      // Skip node_modules and other non-src directories
      if (!['node_modules', 'dist', 'build', '.git', 'scripts'].includes(item)) {
        findFiles(fullPath, files);
      }
    } else if (checkExtensions.some(ext => item.endsWith(ext))) {
      files.push(fullPath);
    }
  });
  
  return files;
}

// Check a file for untranslated strings
function checkFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const untranslated = new Set();
  
  stringPatterns.forEach(pattern => {
    const matches = content.matchAll(pattern);
    for (const match of matches) {
      const text = match[1].trim();
      
      // Skip if too short or matches skip pattern
      if (text.length < 2 || skipPatterns.some(skip => skip.test(text))) continue;
      
      // Skip if only special characters or numbers
      if (/^[\d\s\W]+$/.test(text)) continue;
      
      // Check if it's translated
      if (!translatedStrings.has(text)) {
        // Also check if it's a partial match (for dynamic strings)
        let isPartialMatch = false;
        for (const translated of translatedStrings) {
          if (translated.includes('{') && translated.includes('}')) {
            // Remove placeholders and check
            const pattern = translated.replace(/\{[^}]+\}/g, '.*')
              .replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // Escape special regex chars
              .replace(/\\\.\\\*/g, '.*'); // Restore .* for placeholders
            try {
              if (new RegExp(`^${pattern}$`).test(text)) {
                isPartialMatch = true;
                break;
              }
            } catch (e) {
              // Skip invalid patterns
            }
          }
        }
        
        if (!isPartialMatch) {
          untranslated.add(text);
        }
      }
    }
  });
  
  return Array.from(untranslated);
}

// Main execution
console.log('🔍 Detecting untranslated strings...\n');

const files = findFiles(srcDir);
const allUntranslated = {};
let totalCount = 0;

files.forEach(file => {
  const relativePath = path.relative(srcDir, file);
  const untranslated = checkFile(file);
  
  if (untranslated.length > 0) {
    allUntranslated[relativePath] = untranslated;
    totalCount += untranslated.length;
    console.log(`❌ ${relativePath}: ${untranslated.length} untranslated strings`);
  }
});

if (totalCount === 0) {
  console.log('✅ No untranslated strings found!');
} else {
  console.log(`\n⚠️  Total untranslated strings: ${totalCount}`);
  
  // Save report
  const reportPath = path.join(__dirname, 'untranslated-strings.json');
  fs.writeFileSync(reportPath, JSON.stringify(allUntranslated, null, 2));
  console.log(`\nDetailed report saved to: ${reportPath}`);
  
  // Create a simple list for easy review
  const listPath = path.join(__dirname, 'untranslated-list.txt');
  const allStrings = Object.values(allUntranslated).flat();
  const uniqueStrings = [...new Set(allStrings)].sort();
  fs.writeFileSync(listPath, uniqueStrings.join('\n'));
  console.log(`String list saved to: ${listPath}`);
}