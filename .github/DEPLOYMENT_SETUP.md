# GitHub Actions Deployment Setup Guide

This guide will help you set up automated Firebase deployment using GitHub Actions.

## Prerequisites

- GitHub repository with push access
- Firebase project (`cardestroyer-a61d1`)
- Firebase CLI installed locally (for initial setup)

## Step 1: Get Firebase Credentials

### Option A: Firebase Token (Recommended for CI/CD)

1. **On your local machine with browser access**, run:
   ```bash
   firebase login:ci
   ```

2. This will open a browser for authentication. After logging in, you'll receive a token like:
   ```
   1//0xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

3. **Copy this token** - you'll need it for GitHub secrets.

### Option B: Service Account (Alternative Method)

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `cardestroyer-a61d1`
3. Go to **Project Settings** (gear icon) → **Service Accounts**
4. Click **Generate New Private Key**
5. Save the JSON file securely
6. You'll add this entire JSON content as a GitHub secret

## Step 2: Add Secrets to GitHub

1. Go to your GitHub repository: `https://github.com/akhessin/cardestroyer`

2. Navigate to: **Settings** → **Secrets and variables** → **Actions**

3. Click **New repository secret** and add the following:

### Required Secrets:

#### 1. `FIREBASE_TOKEN`
- **Name:** `FIREBASE_TOKEN`
- **Value:** The token from `firebase login:ci` command
- **Used for:** Deploying Firestore rules

#### 2. `FIREBASE_SERVICE_ACCOUNT`
- **Name:** `FIREBASE_SERVICE_ACCOUNT`
- **Value:** The entire contents of the service account JSON file
- **Format:** Paste the entire JSON (starts with `{` and ends with `}`)
- **Used for:** Deploying hosting files

**Example JSON format:**
```json
{
  "type": "service_account",
  "project_id": "cardestroyer-a61d1",
  "private_key_id": "xxxxx",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...",
  "client_email": "firebase-adminsdk-xxxxx@cardestroyer-a61d1.iam.gserviceaccount.com",
  "client_id": "xxxxx",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://..."
}
```

## Step 3: Verify Setup

Once secrets are added:

1. **Push any commit to `main` branch** - deployment will trigger automatically
2. **Or manually trigger deployment**:
   - Go to: **Actions** tab in GitHub
   - Select: **Deploy to Firebase** workflow
   - Click: **Run workflow**
   - Choose deployment target (all/hosting/firestore)

## Step 4: Monitor Deployment

1. Go to **Actions** tab in your GitHub repository
2. Click on the running workflow
3. Watch the deployment progress in real-time
4. Check the deployment summary at the end

## Deployment Targets

The workflow supports different deployment targets:

- **all** (default): Deploy both hosting and Firestore rules
- **hosting**: Deploy only the web app (static files)
- **firestore**: Deploy only Firestore security rules

## Automatic Deployments

The workflow is configured to automatically deploy when:
- ✅ Code is pushed to `main` branch
- ✅ A pull request is merged to `main`

## Manual Deployments

To deploy manually:
1. Go to **Actions** tab
2. Select **Deploy to Firebase**
3. Click **Run workflow**
4. Select branch and deployment target
5. Click **Run workflow** button

## Troubleshooting

### Issue: "Permission denied" errors
**Solution:** Verify that:
- Firebase service account has correct permissions
- Token hasn't expired (tokens don't expire, but service accounts can be disabled)

### Issue: "Project not found"
**Solution:** Ensure project ID `cardestroyer-a61d1` is correct in:
- `.firebaserc` file
- `firebase.json` file
- GitHub Actions workflow

### Issue: Secrets not working
**Solution:**
- Secret names are case-sensitive
- Secrets are only available after being saved
- Re-create secrets if you suspect they're corrupted

### Issue: Build fails
**Solution:**
- Check Node.js version (should be v22)
- Verify all dependencies are listed in `package.json`
- Review build logs in GitHub Actions

## Testing Before Production

To test deployment without affecting production:

1. Create a preview channel:
   ```bash
   firebase hosting:channel:create staging
   ```

2. Modify workflow to deploy to preview:
   ```yaml
   channelId: staging  # instead of 'live'
   ```

## Security Best Practices

✅ **DO:**
- Rotate service account keys periodically
- Use separate Firebase projects for dev/staging/prod
- Review Firebase usage and billing regularly
- Enable 2FA on your Google account

❌ **DON'T:**
- Commit service account JSON files to git
- Share Firebase tokens publicly
- Use production credentials in development

## Additional Resources

- [Firebase CLI Reference](https://firebase.google.com/docs/cli)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Firebase Hosting Documentation](https://firebase.google.com/docs/hosting)

## Next Steps

After setup is complete:

1. ✅ Test a deployment by pushing a small change
2. ✅ Verify the site loads at: https://cardestroyer-a61d1.web.app
3. ✅ Check Firestore rules are applied in Firebase Console
4. ✅ Monitor the deployment logs for any issues

---

**Need help?** Check the Actions tab in GitHub for detailed error messages, or review Firebase Console logs.
