# Git Setup Instructions

Your Git repository has been initialized and configured! Here's what was done:

## ✅ Completed Setup

1. **Git Repository Initialized**
   - Created local Git repository
   - Configured user: akhessin

2. **Initial Commit Created**
   - All files committed with version v1.2.50
   - Tagged as `v1.2.50`

3. **GitHub Remote Added**
   - Remote URL: https://github.com/akhessin/cardestroyer.git

## 🚀 Next Steps - Manual Push Required

Since GitHub requires authentication, you need to push manually:

### Option 1: Using GitHub CLI (Recommended)
```bash
# Install GitHub CLI if not already installed
brew install gh

# Authenticate with GitHub
gh auth login

# Push to GitHub
git push -u origin main
git push origin --tags
```

### Option 2: Using Personal Access Token
1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Generate a new token with `repo` scope
3. Use the token when prompted for password:
```bash
git push -u origin main
# Username: akhessin
# Password: [your-personal-access-token]
```

### Option 3: Using SSH Key
1. Generate SSH key if you don't have one:
```bash
ssh-keygen -t ed25519 -C "your-email@example.com"
```

2. Add SSH key to GitHub account
3. Switch to SSH URL:
```bash
git remote set-url origin git@github.com:akhessin/cardestroyer.git
git push -u origin main
git push origin --tags
```

## 📋 Version Control Workflow

### Making Changes
```bash
# Make your changes
# ...

# Commit changes
git add .
git commit -m "type: description"

# Push to GitHub
git push
```

### Deploying New Version
```bash
# For bug fixes (1.2.50 → 1.2.51)
npm run deploy:patch

# For new features (1.2.50 → 1.3.0)
npm run deploy:minor

# For breaking changes (1.2.50 → 2.0.0)
npm run deploy:major
```

### Rolling Back
```bash
# List all versions
git tag -l

# Checkout previous version
git checkout v1.2.49

# Build and deploy
npm run build
firebase deploy --only hosting

# Return to latest
git checkout main
```

## 🏷️ Commit Message Convention

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test changes
- `chore:` Maintenance tasks

## 📝 Important Files

- `CHANGELOG.md` - Track all changes
- `README.md` - Project documentation
- `src/version.js` - Version history
- `deploy-new-version.js` - Automated deployment script

## 🔒 Security Notes

- Never commit sensitive data (API keys, passwords)
- The `.gitignore` file excludes `dist/` and `node_modules/`
- Firebase config is safe to commit (public keys only)

## 🎯 Benefits

✅ **Complete History**: Every change is tracked
✅ **Easy Rollback**: Revert to any version instantly
✅ **Collaboration**: Multiple developers can work together
✅ **Backup**: Code safely stored on GitHub
✅ **Professional**: Industry-standard workflow

Once you push to GitHub, all future deployments will automatically push changes!