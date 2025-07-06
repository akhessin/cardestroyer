#!/usr/bin/env node

/**
 * Health check script for Car Destroyer
 * Verifies deployment was successful and game is functional
 */

const https = require('https');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

// Colors for terminal output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

// Configuration
const SITE_URL = 'https://cardestroyer-a61d1.web.app';
const CHECKS = {
  siteLoads: { status: 'pending', message: 'Site loads successfully' },
  assetsLoad: { status: 'pending', message: 'Assets load without 404s' },
  versionMatch: { status: 'pending', message: 'Version numbers match' },
  firebaseConfig: { status: 'pending', message: 'Firebase configuration present' },
  gameScripts: { status: 'pending', message: 'Game scripts load correctly' },
  manifestFile: { status: 'pending', message: 'Web manifest accessible' }
};

// Helper function to make HTTPS requests
function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, data }));
    }).on('error', reject);
  });
}

// Check if site loads
async function checkSiteLoads() {
  try {
    const response = await httpsGet(SITE_URL);
    if (response.statusCode === 200) {
      CHECKS.siteLoads.status = 'passed';
      
      // Check for critical content
      if (response.data.includes('Car Destroyer')) {
        CHECKS.siteLoads.message += ' ✓';
      } else {
        CHECKS.siteLoads.status = 'warning';
        CHECKS.siteLoads.message += ' (missing title)';
      }
    } else {
      CHECKS.siteLoads.status = 'failed';
      CHECKS.siteLoads.message += ` (HTTP ${response.statusCode})`;
    }
  } catch (error) {
    CHECKS.siteLoads.status = 'failed';
    CHECKS.siteLoads.message += ` (${error.message})`;
  }
}

// Check if assets load
async function checkAssets() {
  try {
    const mainPage = await httpsGet(SITE_URL);
    
    // Extract asset URLs from the HTML
    const cssMatch = mainPage.data.match(/href="([^"]+\.css)"/);
    const jsMatch = mainPage.data.match(/src="([^"]+\.js)"/);
    
    let assetsFailed = false;
    
    if (cssMatch) {
      const cssUrl = new URL(cssMatch[1], SITE_URL).href;
      const cssResponse = await httpsGet(cssUrl);
      if (cssResponse.statusCode !== 200) {
        assetsFailed = true;
        CHECKS.assetsLoad.message += ` (CSS: ${cssResponse.statusCode})`;
      }
    }
    
    if (jsMatch) {
      const jsUrl = new URL(jsMatch[1], SITE_URL).href;
      const jsResponse = await httpsGet(jsUrl);
      if (jsResponse.statusCode !== 200) {
        assetsFailed = true;
        CHECKS.assetsLoad.message += ` (JS: ${jsResponse.statusCode})`;
      }
    }
    
    CHECKS.assetsLoad.status = assetsFailed ? 'failed' : 'passed';
  } catch (error) {
    CHECKS.assetsLoad.status = 'failed';
    CHECKS.assetsLoad.message += ` (${error.message})`;
  }
}

// Check version consistency
async function checkVersion() {
  try {
    // Get local version
    const packageJson = require('../package.json');
    const localVersion = packageJson.version;
    
    // Get deployed version from site
    const mainPage = await httpsGet(SITE_URL);
    const versionMatch = mainPage.data.match(/Version (\d+\.\d+\.\d+)/);
    
    if (versionMatch) {
      const deployedVersion = versionMatch[1];
      if (localVersion === deployedVersion) {
        CHECKS.versionMatch.status = 'passed';
        CHECKS.versionMatch.message += ` (${deployedVersion})`;
      } else {
        CHECKS.versionMatch.status = 'warning';
        CHECKS.versionMatch.message += ` (local: ${localVersion}, deployed: ${deployedVersion})`;
      }
    } else {
      CHECKS.versionMatch.status = 'warning';
      CHECKS.versionMatch.message += ' (could not detect deployed version)';
    }
  } catch (error) {
    CHECKS.versionMatch.status = 'warning';
    CHECKS.versionMatch.message += ` (${error.message})`;
  }
}

// Check Firebase configuration
async function checkFirebaseConfig() {
  try {
    const mainPage = await httpsGet(SITE_URL);
    
    if (mainPage.data.includes('firebase') && mainPage.data.includes('initializeApp')) {
      CHECKS.firebaseConfig.status = 'passed';
    } else {
      CHECKS.firebaseConfig.status = 'warning';
      CHECKS.firebaseConfig.message += ' (Firebase code not detected)';
    }
  } catch (error) {
    CHECKS.firebaseConfig.status = 'failed';
    CHECKS.firebaseConfig.message += ` (${error.message})`;
  }
}

// Check game scripts
async function checkGameScripts() {
  try {
    const safariFixUrl = `${SITE_URL}/safari-cors-fix.js`;
    const safariResponse = await httpsGet(safariFixUrl);
    
    if (safariResponse.statusCode === 200) {
      CHECKS.gameScripts.status = 'passed';
    } else {
      CHECKS.gameScripts.status = 'warning';
      CHECKS.gameScripts.message += ' (Safari fix script missing)';
    }
  } catch (error) {
    CHECKS.gameScripts.status = 'warning';
    CHECKS.gameScripts.message += ` (${error.message})`;
  }
}

// Check web manifest
async function checkManifest() {
  try {
    const manifestUrl = `${SITE_URL}/site.webmanifest`;
    const response = await httpsGet(manifestUrl);
    
    if (response.statusCode === 200) {
      const manifest = JSON.parse(response.data);
      if (manifest.name === 'Car Destroyer') {
        CHECKS.manifestFile.status = 'passed';
      } else {
        CHECKS.manifestFile.status = 'warning';
        CHECKS.manifestFile.message += ' (incorrect app name)';
      }
    } else {
      CHECKS.manifestFile.status = 'warning';
      CHECKS.manifestFile.message += ` (HTTP ${response.statusCode})`;
    }
  } catch (error) {
    CHECKS.manifestFile.status = 'warning';
    CHECKS.manifestFile.message += ` (${error.message})`;
  }
}

// Print results
function printResults() {
  console.log('\n🏥 Car Destroyer Health Check Results');
  console.log('=====================================\n');
  
  let allPassed = true;
  let hasWarnings = false;
  
  for (const [key, check] of Object.entries(CHECKS)) {
    let icon, color;
    
    switch (check.status) {
      case 'passed':
        icon = '✅';
        color = colors.green;
        break;
      case 'warning':
        icon = '⚠️ ';
        color = colors.yellow;
        hasWarnings = true;
        break;
      case 'failed':
        icon = '❌';
        color = colors.red;
        allPassed = false;
        break;
      default:
        icon = '⏳';
        color = colors.blue;
    }
    
    console.log(`${icon} ${color}${check.message}${colors.reset}`);
  }
  
  console.log('\n=====================================');
  
  if (allPassed && !hasWarnings) {
    console.log(`${colors.green}✅ All health checks passed!${colors.reset}`);
    console.log('\nYour deployment is healthy! 🎉');
  } else if (allPassed) {
    console.log(`${colors.yellow}⚠️  Health checks passed with warnings${colors.reset}`);
    console.log('\nDeployment is functional but review warnings above.');
  } else {
    console.log(`${colors.red}❌ Some health checks failed!${colors.reset}`);
    console.log('\nDeployment may have issues. Please investigate.');
  }
  
  console.log(`\nSite URL: ${colors.blue}${SITE_URL}${colors.reset}`);
}

// Run all checks
async function runHealthChecks() {
  console.log('🔍 Running health checks for Car Destroyer...\n');
  
  // Run checks in parallel where possible
  await Promise.all([
    checkSiteLoads(),
    checkAssets(),
    checkVersion(),
    checkFirebaseConfig(),
    checkGameScripts(),
    checkManifest()
  ]);
  
  printResults();
}

// Execute health checks
runHealthChecks().catch(error => {
  console.error(`${colors.red}Error running health checks: ${error.message}${colors.reset}`);
  process.exit(1);
});