# Hemingway's Desk

An AI-powered essay editing co-pilot that helps you cut, refine, and perfect your writing in the style of Ernest Hemingway.

## Features

- **Smart Word Cutting**: AI suggests specific sentences to remove when over word count
- **Em-Dash Elimination**: Finds and fixes all em-dashes (as Hemingway never used them)
- **Paragraph Restructuring**: Suggests splitting or combining paragraphs
- **Style Guide Alignment**: Ensures writing matches James Luddy's specific voice patterns
- **Essay Management**: Save drafts and completed essays with export/import functionality
- **Persistent Storage**: Your work is saved locally and persists between sessions

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Lucide React Icons
- Claude API for AI suggestions

## Local Development

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Deployment

This app is optimized for deployment on Vercel, Netlify, or any static hosting service.

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your GitHub repo to Vercel
3. Deploy automatically

### Manual Build

```bash
npm run build
```

The `dist` folder contains the production build ready for deployment.

## Usage

1. Paste your essay into the editor
2. Set your target word count
3. Click "Get AI Suggestions" 
4. Review and apply suggested cuts, style fixes, and improvements
5. Save your work to Drafts or Completed folders
6. Export your essays to keep backups

## Note

This tool requires an Anthropic API connection for AI suggestions. The API calls are made directly from the browser to Anthropic's servers.
