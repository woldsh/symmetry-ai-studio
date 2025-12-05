# Deploy to Vercel

## Quick Deploy

1. **Push to GitHub** (if not already done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

2. **Deploy to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New Project"
   - Import your GitHub repository
   - Vercel will auto-detect Vite settings

3. **Set Environment Variable**:
   - In your Vercel project settings
   - Go to "Settings" → "Environment Variables"
   - Add: `VITE_API_KEY` = `AIzaSyDoBqFO3xJ8RXNMDQabzhW-HUUOPi2-10Q`
   - Click "Save"

4. **Redeploy**:
   - After adding the environment variable
   - Go to "Deployments" tab
   - Click the three dots on the latest deployment
   - Click "Redeploy"

## Alternative: Deploy with Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variable
vercel env add VITE_API_KEY

# Enter your API key when prompted
AIzaSyDoBqFO3xJ8RXNMDQabzhW-HUUOPi2-10Q

# Redeploy with environment variable
vercel --prod
```

## Important Notes

⚠️ **API Key Security**: Your API key will be exposed in the browser. Consider:
- Setting up API key restrictions in Google Cloud Console
- Restricting to your Vercel domain only
- Using a backend proxy for production apps

✅ **The aistudiocdn.com resources should work** when deployed to Vercel since they appear to be publicly accessible CDN URLs.
