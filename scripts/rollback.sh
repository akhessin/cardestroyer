#!/bin/bash

# Rollback script for Car Destroyer
# Quickly revert to a previous working version

echo "🔄 Car Destroyer Rollback Tool"
echo "=============================="

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Function to show usage
show_usage() {
    echo "Usage: $0 [options]"
    echo ""
    echo "Options:"
    echo "  -v VERSION    Rollback to specific version (e.g., 1.2.83)"
    echo "  -t TAG        Rollback to specific git tag"
    echo "  -l            List recent versions and tags"
    echo "  -f            Force rollback without confirmation"
    echo "  -h            Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 -l                    # List recent versions"
    echo "  $0 -v 1.2.83            # Rollback to version 1.2.83"
    echo "  $0 -t pre-deploy-20250705-143022  # Rollback to tag"
}

# Parse command line arguments
FORCE=false
LIST_ONLY=false
VERSION=""
TAG=""

while getopts "v:t:lfh" opt; do
    case $opt in
        v)
            VERSION="$OPTARG"
            ;;
        t)
            TAG="$OPTARG"
            ;;
        l)
            LIST_ONLY=true
            ;;
        f)
            FORCE=true
            ;;
        h)
            show_usage
            exit 0
            ;;
        \?)
            echo "Invalid option: -$OPTARG" >&2
            show_usage
            exit 1
            ;;
    esac
done

# List recent versions if requested
if [ "$LIST_ONLY" = true ]; then
    echo -e "\n${BLUE}Recent Git Tags:${NC}"
    git tag -l | grep -E "(^v[0-9]|pre-deploy)" | tail -20 | sort -V
    
    echo -e "\n${BLUE}Recent Firebase Releases:${NC}"
    firebase hosting:releases:list | head -20
    
    echo -e "\n${BLUE}Current Version:${NC}"
    CURRENT_VERSION=$(grep "APP_VERSION = " src/version.js | cut -d"'" -f2)
    echo "App Version: $CURRENT_VERSION"
    
    exit 0
fi

# Determine target for rollback
TARGET=""
if [ -n "$VERSION" ]; then
    TARGET="v$VERSION"
    echo -e "🎯 Target version: ${YELLOW}$VERSION${NC}"
elif [ -n "$TAG" ]; then
    TARGET="$TAG"
    echo -e "🎯 Target tag: ${YELLOW}$TAG${NC}"
else
    echo -e "${RED}Error: No version or tag specified${NC}"
    show_usage
    exit 1
fi

# Check if target exists
if ! git rev-parse "$TARGET" >/dev/null 2>&1; then
    echo -e "${RED}Error: Target '$TARGET' not found in git history${NC}"
    echo "Use -l option to list available versions"
    exit 1
fi

# Get current state
CURRENT_VERSION=$(grep "APP_VERSION = " src/version.js | cut -d"'" -f2)
CURRENT_BRANCH=$(git branch --show-current)

echo -e "\n${YELLOW}Current State:${NC}"
echo "  Version: $CURRENT_VERSION"
echo "  Branch: $CURRENT_BRANCH"

# Confirm rollback
if [ "$FORCE" != true ]; then
    echo -e "\n${RED}⚠️  WARNING: This will rollback to $TARGET${NC}"
    echo "This action will:"
    echo "  1. Checkout the target version"
    echo "  2. Build the project"
    echo "  3. Deploy to Firebase"
    echo ""
    read -p "Are you sure you want to continue? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Rollback cancelled."
        exit 0
    fi
fi

# Create backup tag
BACKUP_TAG="rollback-backup-$(date +%Y%m%d-%H%M%S)"
echo -e "\n${BLUE}Creating backup tag: $BACKUP_TAG${NC}"
git tag "$BACKUP_TAG"

# Perform rollback
echo -e "\n${BLUE}Starting rollback process...${NC}"

# Step 1: Checkout target
echo "1. Checking out $TARGET..."
git checkout "$TARGET"
if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to checkout target version${NC}"
    exit 1
fi

# Step 2: Install dependencies (in case they changed)
echo -e "\n2. Installing dependencies..."
npm install --silent
if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to install dependencies${NC}"
    exit 1
fi

# Step 3: Build project
echo -e "\n3. Building project..."
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}Build failed${NC}"
    exit 1
fi

# Step 4: Deploy to Firebase
echo -e "\n4. Deploying to Firebase..."
firebase deploy --only hosting
if [ $? -ne 0 ]; then
    echo -e "${RED}Firebase deployment failed${NC}"
    exit 1
fi

# Success!
NEW_VERSION=$(grep "APP_VERSION = " src/version.js | cut -d"'" -f2 2>/dev/null || echo "unknown")
echo -e "\n${GREEN}✅ Rollback completed successfully!${NC}"
echo -e "Rolled back from ${RED}$CURRENT_VERSION${NC} to ${GREEN}$NEW_VERSION${NC}"
echo ""
echo "Next steps:"
echo "  1. Verify the site is working: https://cardestroyer-a61d1.web.app"
echo "  2. Test core functionality"
echo "  3. Monitor for any issues"
echo ""
echo -e "To return to the latest version, run:"
echo -e "  ${YELLOW}git checkout $CURRENT_BRANCH${NC}"
echo -e "  ${YELLOW}npm run build && firebase deploy --only hosting${NC}"
echo ""
echo -e "Backup created at: ${BLUE}$BACKUP_TAG${NC}"