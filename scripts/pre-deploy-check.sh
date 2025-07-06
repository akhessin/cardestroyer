#!/bin/bash

# Pre-deployment verification script for Car Destroyer
# This script ensures the build is ready for production

echo "🔍 Starting pre-deployment checks for Car Destroyer..."
echo "=================================================="

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Track if any checks fail
CHECKS_PASSED=true

# Function to print check results
print_check() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓${NC} $2"
    else
        echo -e "${RED}✗${NC} $2"
        CHECKS_PASSED=false
    fi
}

# 1. Check Node.js is available
echo -e "\n📦 Checking environment..."
node --version > /dev/null 2>&1
print_check $? "Node.js is installed"

# 2. Check dependencies are installed
echo -e "\n📚 Checking dependencies..."
if [ -d "node_modules" ]; then
    print_check 0 "Dependencies are installed"
else
    print_check 1 "Dependencies not installed - run 'npm install'"
fi

# 3. Run translation validation
echo -e "\n🌍 Validating translations..."
npm run i18n:check --silent
TRANSLATION_RESULT=$?
print_check $TRANSLATION_RESULT "All translations are complete"

# 4. Check for common issues in code
echo -e "\n🔎 Checking for common issues..."

# Check for console.log statements (excluding polyfills)
CONSOLE_LOGS=$(grep -r "console\.log" src/ --exclude="*.polyfill.js" | grep -v "// console.log" | wc -l)
if [ $CONSOLE_LOGS -gt 5 ]; then
    echo -e "${YELLOW}⚠${NC}  Found $CONSOLE_LOGS console.log statements (warning only)"
else
    print_check 0 "Minimal console.log usage"
fi

# Check for debugger statements
DEBUGGERS=$(grep -r "debugger" src/ | wc -l)
if [ $DEBUGGERS -eq 0 ]; then
    print_check 0 "No debugger statements found"
else
    print_check 1 "Found $DEBUGGERS debugger statements - remove before deploy"
fi

# 5. Try to build the project
echo -e "\n🏗️  Testing build process..."
npm run build --silent
BUILD_RESULT=$?
print_check $BUILD_RESULT "Build completed successfully"

if [ $BUILD_RESULT -eq 0 ]; then
    # Check build output exists
    if [ -d "dist" ] && [ -f "dist/index.html" ]; then
        print_check 0 "Build output verified"
        
        # Check build size
        BUILD_SIZE=$(du -sh dist | cut -f1)
        echo -e "${GREEN}✓${NC} Build size: $BUILD_SIZE"
    else
        print_check 1 "Build output missing"
    fi
fi

# 6. Check version consistency
echo -e "\n🏷️  Checking version consistency..."
PACKAGE_VERSION=$(node -p "require('./package.json').version")
VERSION_JS=$(grep "APP_VERSION = " src/version.js | cut -d"'" -f2)

if [ "$PACKAGE_VERSION" = "$VERSION_JS" ]; then
    print_check 0 "Version numbers match: $PACKAGE_VERSION"
else
    print_check 1 "Version mismatch - package.json: $PACKAGE_VERSION, version.js: $VERSION_JS"
fi

# 7. Check for Firebase configuration
echo -e "\n🔥 Checking Firebase setup..."
if [ -f "firebase.json" ]; then
    print_check 0 "Firebase configuration found"
else
    print_check 1 "Firebase configuration missing"
fi

# 8. Performance checks
echo -e "\n⚡ Checking performance considerations..."

# Check for excessive particle limits
PARTICLE_LIMIT=$(grep -E "particlesRef\.current\.length.*>" src/App.jsx | grep -oE "[0-9]+" | sort -n | tail -1)
if [ -z "$PARTICLE_LIMIT" ] || [ "$PARTICLE_LIMIT" -le 500 ]; then
    print_check 0 "Particle limits within bounds"
else
    print_check 1 "Particle limit too high: $PARTICLE_LIMIT (max: 500)"
fi

# 9. Safari compatibility reminders
echo -e "\n🌐 Safari compatibility checklist:"
echo "  Please manually verify:"
echo "  [ ] Intro animation works on Safari mobile"
echo "  [ ] Touch controls responsive"
echo "  [ ] No black screen issues"
echo "  [ ] Name change modal functions"

# Final summary
echo -e "\n=================================================="
if [ "$CHECKS_PASSED" = true ]; then
    echo -e "${GREEN}✅ All automated checks passed!${NC}"
    echo -e "\nReady to deploy with: ${YELLOW}npm run deploy:all${NC}"
    exit 0
else
    echo -e "${RED}❌ Some checks failed!${NC}"
    echo -e "\nPlease fix the issues above before deploying."
    exit 1
fi