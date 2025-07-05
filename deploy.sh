#!/bin/bash

# Deploy script for Car Destroyer
# This script builds the app and deploys to both Firebase and GitHub

echo "🚀 Starting deployment process..."

# Check if there are uncommitted changes
if [[ -n $(git status -s) ]]; then
    echo "⚠️  Warning: You have uncommitted changes. Please commit them first."
    echo "Current status:"
    git status -s
    read -p "Do you want to continue anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "❌ Deployment cancelled."
        exit 1
    fi
fi

# Build the app
echo "📦 Building the app..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed. Aborting deployment."
    exit 1
fi

# Deploy to Firebase
echo "☁️  Deploying to Firebase..."
firebase deploy --only hosting

if [ $? -ne 0 ]; then
    echo "❌ Firebase deployment failed."
    exit 1
fi

# Check if we need to push to GitHub
if [[ -n $(git status --porcelain) ]]; then
    echo "📝 Committing changes to GitHub..."
    
    # Get version from version.js
    VERSION=$(grep -o "APP_VERSION = '[^']*'" src/version.js | cut -d"'" -f2)
    
    # Stage all changes
    git add -A
    
    # Create commit message
    git commit -m "Deploy version $VERSION to production

🤖 Generated with [Claude Code](https://claude.ai/code)

Co-Authored-By: Claude <noreply@anthropic.com>"
    
    # Push to GitHub
    echo "🐙 Pushing to GitHub..."
    git push origin main
    
    if [ $? -ne 0 ]; then
        echo "⚠️  GitHub push failed. You may need to push manually."
    else
        echo "✅ GitHub push successful!"
    fi
else
    echo "ℹ️  No changes to push to GitHub."
fi

echo "✅ Deployment complete!"
echo "🌐 Firebase: https://cardestroyer-a61d1.web.app"
echo "🐙 GitHub: https://github.com/akhessin/cardestroyer"