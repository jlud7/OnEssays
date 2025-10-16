# Google OAuth Setup Guide

Follow these steps to enable Google authentication in your Hemingway's Desk app.

## Step 1: Create Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. If prompted, configure the OAuth consent screen:
   - Choose **External** user type
   - Fill in app name: "Hemingway's Desk"
   - Add your email as support email
   - Skip optional fields
   - Add scopes: `userinfo.email` and `userinfo.profile`
   - Save and continue
6. For Application type, select **Web application**
7. Name it "Hemingway's Desk Web Client"

## Step 2: Configure Authorized Redirect URIs

Add these redirect URIs (you'll need your Supabase project URL):

**For Development:**
```
https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback
```

**For Production (Vercel):**
```
https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback
```

To find your Supabase project URL:
- Go to your Supabase dashboard
- Settings → API
- Look for "Project URL" (e.g., `https://qxokfcjursuafzdyxdgs.supabase.co`)

## Step 3: Save Your Credentials

After creating the OAuth client:
1. Copy the **Client ID**
2. Copy the **Client Secret**
3. Keep these safe - you'll need them in the next step

## Step 4: Configure Supabase

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to **Authentication** → **Providers**
4. Find **Google** in the list
5. Enable the Google provider
6. Paste your **Client ID**
7. Paste your **Client Secret**
8. Click **Save**

## Step 5: Test It Out

1. Push your updated code to GitHub (if using Vercel)
2. Or run locally with `npm run dev`
3. Go to your login page
4. Click "Continue with Google"
5. Sign in with your Google account
6. You should be redirected back to the app and logged in!

## Troubleshooting

**"Redirect URI mismatch" error:**
- Make sure you added the exact Supabase callback URL to Google Console
- Format: `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`

**Google sign-in button not working:**
- Check browser console for errors
- Verify Google provider is enabled in Supabase
- Ensure Client ID and Secret are correct

**Users not being created:**
- Check Supabase Auth logs in Dashboard → Authentication → Logs
- Verify Row Level Security policies allow user creation

## Optional: Add More OAuth Providers

Supabase also supports:
- **GitHub** - Great for developer-focused apps
- **Apple** - Required for iOS apps
- **Facebook, Discord, Twitter, etc.**

The setup process is similar - enable the provider in Supabase and configure OAuth credentials with the respective service.
