# AI Features Setup Guide

Your Hemingway's Desk app now includes powerful AI editing features powered by Claude AI!

## Get Your Claude API Key

1. Go to [console.anthropic.com](https://console.anthropic.com/)
2. Sign up or log in
3. Navigate to **API Keys**
4. Click **Create Key**
5. Copy your API key (starts with `sk-ant-api03-...`)

## Configure for Local Development

1. Create a `.env` file in your project root:
```bash
cp .env.example .env
```

2. Add your Claude API key:
```bash
CLAUDE_API_KEY=sk-ant-api03-your_actual_key_here
```

3. Start your dev server:
```bash
npm run dev
```

## Configure for Vercel Deployment

1. Go to your [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project
3. Go to **Settings** → **Environment Variables**
4. Add a new variable:
   - **Name**: `CLAUDE_API_KEY`
   - **Value**: Your Claude API key
   - **Environments**: Production, Preview, Development (check all)
5. Click **Save**
6. **Redeploy** your app for changes to take effect

## AI Features Available

Once configured, click the **AI Assistant** button to access:

### 1. Word Cutting
- Analyzes your essay when you're over the target word count
- Suggests specific sentences/phrases to remove
- Explains why each cut improves the writing
- One-click removal

### 2. Em-Dash Elimination
- Finds all em-dashes (—) in your writing
- Hemingway never used them!
- Suggests fixes: periods, commas, rewrites
- One-click application

### 3. Paragraph Restructuring
- Identifies paragraphs that are too long
- Suggests where to split or combine
- Follows Hemingway's short, punchy style
- Improves flow and readability

### 4. Style Guide Alignment
- Detects passive voice → suggests active voice
- Finds unnecessary adverbs and flowery language
- Catches "telling" vs "showing"
- Makes writing more direct and powerful

## How It Works

The app uses Vercel serverless functions to keep your API key secure:

```
Your Browser → Vercel Function → Claude API → AI Suggestions
```

The API key is **never exposed** in the frontend - it stays safely on the backend.

## Costs

Claude API pricing (as of 2024):
- **Input**: ~$3 per million tokens
- **Output**: ~$15 per million tokens

Typical essay analysis costs **$0.01-0.05** per request.

For normal use (10-20 AI requests per day), expect **$5-10/month**.

## Troubleshooting

**"Claude API key not configured" error:**
- Make sure `CLAUDE_API_KEY` is set in Vercel environment variables
- Redeploy after adding the variable
- Check the variable name is exact (case-sensitive)

**AI panel shows error:**
- Check browser console for details
- Verify your API key is valid
- Make sure you have API credits in your Anthropic account

**Slow responses:**
- Claude API typically responds in 2-10 seconds
- Longer essays take more time to analyze
- This is normal - AI analysis is thorough!

## Tips for Best Results

1. **Write first, edit later** - Get your thoughts down before asking for AI suggestions
2. **Use Word Cutting** when you're 10-20% over your target
3. **Run Style Guide** last - after you've structured and cut the essay
4. **Don't accept every suggestion** - You're the writer, AI is just a tool
5. **Save often** - Auto-save runs every 30 seconds

Enjoy your AI-powered writing assistant! 🚀
