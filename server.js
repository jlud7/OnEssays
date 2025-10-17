import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: '.env.local' });

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Import the AI suggestions handler
const handler = (await import('./api/ai-suggestions.js')).default;

// Handle AI suggestions endpoint
app.post('/api/ai-suggestions', async (req, res) => {
  // Set environment variables for the handler
  process.env.CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
  process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY;

  // Call the Vercel function handler
  await handler(req, res);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
  console.log('Claude API Key:', process.env.CLAUDE_API_KEY ? '✓ Configured' : '✗ Missing');
  console.log('OpenAI API Key:', process.env.OPENAI_API_KEY ? '✓ Configured' : '✗ Missing');
});