# Custom Domain Setup Guide

Follow these steps to use **hemingwaysdesk.com** instead of the Vercel/Supabase URLs.

## Prerequisites

✅ Domain purchased: `hemingwaysdesk.com`
✅ Access to domain registrar DNS settings
✅ Vercel project deployed
✅ Google OAuth configured

## Step 1: Add Domain to Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your **OnEssays** project
3. Navigate to **Settings** → **Domains**
4. Click **Add Domain**
5. Enter: `hemingwaysdesk.com`
6. Also add: `www.hemingwaysdesk.com`
7. Vercel will show you DNS records to configure

## Step 2: Configure DNS at Your Domain Registrar

Log into your domain registrar (Namecheap, GoDaddy, etc.) and add these records:

### For Root Domain (hemingwaysdesk.com)

```
Type: A
Name: @ (or leave blank)
Value: 76.76.21.21
TTL: Automatic or 3600
```

### For WWW Subdomain

```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
TTL: Automatic or 3600
```

**Note**: DNS propagation can take 5-60 minutes. Vercel will show a checkmark when it's ready.

## Step 3: Update Supabase Site URL

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to **Authentication** → **URL Configuration**
4. Update **Site URL** to: `https://hemingwaysdesk.com`
5. Under **Redirect URLs**, add:
   ```
   https://hemingwaysdesk.com
   https://hemingwaysdesk.com/**
   https://www.hemingwaysdesk.com
   https://www.hemingwaysdesk.com/**
   ```

## Step 4: Update Google OAuth Settings

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services** → **Credentials**
3. Click on your OAuth 2.0 Client ID
4. Under **Authorized JavaScript origins**, add:
   ```
   https://hemingwaysdesk.com
   https://www.hemingwaysdesk.com
   ```
5. Under **Authorized redirect URIs**, you should have:
   ```
   https://qxokfcjursuafzdyxdgs.supabase.co/auth/v1/callback
   ```
   (This stays the same - Supabase handles the OAuth callback)
6. Click **Save**

## Step 5: Test the Setup

1. Wait for DNS propagation (5-60 minutes)
2. Visit `https://hemingwaysdesk.com`
3. Click "Continue with Google"
4. The consent screen should now show your domain
5. Verify you can sign in successfully

## Step 6: Set Primary Domain in Vercel (Optional)

If you want `hemingwaysdesk.com` to be the primary domain:

1. Vercel Dashboard → Your project → **Settings** → **Domains**
2. Find `hemingwaysdesk.com` in the list
3. Click the three dots → **Set as Primary Domain**
4. All traffic to other domains will redirect here

## Troubleshooting

**DNS not propagating:**
- Check DNS settings at registrar
- Use [dnschecker.org](https://dnschecker.org) to verify propagation
- Wait up to 24 hours (usually much faster)

**OAuth still showing Supabase URL:**
- Clear browser cache and cookies
- Make sure Site URL is updated in Supabase
- Verify Google OAuth has the new origins

**Domain shows 404:**
- Ensure Vercel deployment is successful
- Check that DNS A record points to correct IP
- Verify domain is added in Vercel settings

## What Changes

**Before:**
- URL: `https://your-project.vercel.app`
- OAuth screen: "Continue to qxokfcjursuafzdyxdgs.supabase.co"

**After:**
- URL: `https://hemingwaysdesk.com`
- OAuth screen: "Continue to hemingwaysdesk.com"

Much more professional! 🎉

## Code Updates

The code has been updated to automatically use the custom domain in production:
- Production: Uses `https://hemingwaysdesk.com`
- Local dev: Uses `http://localhost:5173`

No environment variables needed - it's handled automatically!
