#!/usr/bin/env node

// Script to extract all text strings from App.jsx and prepare them for translation
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read App.jsx
const appPath = path.join(__dirname, '..', 'App.jsx');
const appContent = fs.readFileSync(appPath, 'utf8');

// Regular expressions to find text strings
const patterns = [
  // Text in JSX elements: >text<
  />([^<>{}\n]+)</g,
  // String literals in quotes
  /'([^']+)'/g,
  /"([^"]+)"/g,
  // Template literals (basic)
  /`([^`]+)`/g,
];

const extractedStrings = new Set();
const skipPatterns = [
  /^[A-Z_]+$/, // Constants
  /^[\d\s\.\-\+\*\/\(\)]+$/, // Numbers and math
  /^https?:\/\//, // URLs
  /^[a-z0-9\-_]+$/, // IDs and keys
  /^\s*$/, // Empty or whitespace
  /^(div|span|button|input|form|section|header|footer|nav|aside|main|article)$/, // HTML tags
  /^(className|style|onClick|onChange|onSubmit|ref|key|id|type|value|placeholder)$/, // React props
  /^(px|rem|em|vh|vw|%)$/, // CSS units
];

// Extract strings
patterns.forEach(pattern => {
  const matches = appContent.matchAll(pattern);
  for (const match of matches) {
    const text = match[1].trim();
    
    // Skip if matches any skip pattern
    if (skipPatterns.some(skip => skip.test(text))) continue;
    
    // Skip if too short or too long
    if (text.length < 2 || text.length > 200) continue;
    
    // Skip if it's a number or special character only
    if (/^[\d\s\W]+$/.test(text)) continue;
    
    extractedStrings.add(text);
  }
});

// Sort and save extracted strings
const sortedStrings = Array.from(extractedStrings).sort();

// Create a mapping file
const mapping = {};
sortedStrings.forEach(str => {
  // Generate a key from the string
  const key = str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 50);
  
  mapping[key] = str;
});

// Save to file
const outputPath = path.join(__dirname, 'extracted-strings.json');
fs.writeFileSync(outputPath, JSON.stringify(mapping, null, 2));

console.log(`Extracted ${sortedStrings.length} unique strings`);
console.log(`Saved to ${outputPath}`);

// Also create a file with all strings for manual review
const reviewPath = path.join(__dirname, 'strings-for-review.txt');
fs.writeFileSync(reviewPath, sortedStrings.join('\n'));
console.log(`String list saved to ${reviewPath}`);