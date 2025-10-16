# Hemingway's Desk

A multi-user AI-powered essay editing platform that helps writers cut, refine, and perfect their writing. Built with React, Supabase, and the Anthropic Claude API.

## Features

- **Modern Authentication**: Google OAuth + traditional email/password login
- **Multi-User Platform**: Secure user authentication and personal essay storage
- **Smart Word Cutting**: AI suggests specific sentences to remove when over word count
- **Em-Dash Elimination**: Finds and fixes all em-dashes (as Hemingway never used them)
- **Paragraph Restructuring**: Suggests splitting or combining paragraphs
- **Style Guide Alignment**: Ensures writing matches James Luddy's specific voice patterns
- **Real-time Sync**: Essays sync across all your devices instantly
- **Version History**: Track changes over time (database ready)
- **Export/Import**: Backup and restore your essays

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Real-time)
- **AI**: Anthropic Claude API
- **Hosting**: Vercel (frontend) + Supabase (backend)

## Setup Instructions

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Wait for the database to be ready (2-3 minutes)

### 2. Set Up Database Schema

1. In your Supabase dashboard, go to the SQL Editor
2. Copy the contents of `supabase-schema.sql` 
3. Paste and run the SQL to create tables and security policies

### 3. Get Your Supabase Credentials

1. In Supabase dashboard, go to Settings → API
2. Copy your Project URL and anon/public key
3. Create a `.env` file in your project root:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

### 4. Set Up Google OAuth (Optional but Recommended)

For modern one-click Google sign-in, follow the detailed guide:

📖 **[Google OAuth Setup Guide](GOOGLE_AUTH_SETUP.md)**

Quick summary:
1. Create OAuth credentials in Google Cloud Console
2. Add your Supabase callback URL to authorized redirects
3. Enable Google provider in Supabase Authentication settings
4. Paste your Client ID and Secret

**Note**: The app works with email/password auth without this step, but Google OAuth provides a much better user experience.

### 5. Deploy to Vercel

1. Push your code to GitHub
2. Connect your GitHub repo to Vercel
3. Add your environment variables in Vercel dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy!

### 6. Local Development

```bash
# Install dependencies
npm install

# Create .env file with your Supabase credentials (see above)

# Start development server
npm run dev
```

## Database Schema

The app uses these main tables:

- **essays**: User essays with title, content, word count, folder (drafts/completed)
- **essay_versions**: Version history for tracking changes over time
- **Row Level Security**: Users can only access their own essays

## Security Features

- Modern OAuth 2.0 authentication with Google (one-click sign-in)
- Traditional email/password authentication via Supabase Auth
- Row Level Security ensures data isolation between users
- API keys are safe to expose in frontend (anon key only)
- All database access is authenticated and authorized

## Scaling Considerations

- **Free Tier**: 500MB database, 2GB bandwidth (hundreds of users)
- **Pro Tier**: $25/month for unlimited usage
- **Real-time**: Essays sync instantly across devices
- **Edge Functions**: Can add serverless functions for AI processing

## Future Features

The database is ready for:
- Essay version history and rollback
- Collaborative editing
- Essay sharing and permissions
- Usage analytics and insights
- Advanced search across essays

## Support

- Supabase docs: [supabase.com/docs](https://supabase.com/docs)
- Vercel docs: [vercel.com/docs](https://vercel.com/docs)
- Issues: Create a GitHub issue

## Architecture

```
React Frontend (Vercel)
       ↕
Supabase API Layer
       ↕  
PostgreSQL Database + Auth + Real-time
       ↕
Anthropic Claude API (AI suggestions)
```

The platform handles user management, data persistence, and real-time sync automatically through Supabase's managed services.

