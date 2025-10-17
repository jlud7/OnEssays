// Vercel Serverless Function for Hybrid AI Suggestions
// Uses Claude Sonnet 4.5 for deep analysis, GPT-4o-mini for simple edits
// This keeps your API keys secure on the backend

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

  if (!CLAUDE_API_KEY || !OPENAI_API_KEY) {
    return res.status(500).json({ error: 'API keys not configured' });
  }

  try {
    const { essay, suggestionType, targetWordCount } = req.body;

    if (!essay || !suggestionType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Build prompt based on suggestion type
    let prompt = '';

    switch (suggestionType) {
      case 'wordCutting':
        const currentWordCount = essay.trim().split(/\s+/).length;
        const wordsToRemove = currentWordCount - targetWordCount;
        prompt = `You are a ruthless editor in the style of Ernest Hemingway. The essay below is ${currentWordCount} words but needs to be cut to ${targetWordCount} words (remove ${wordsToRemove} words).

Provide SPECIFIC sentences or phrases to cut. For each suggestion:
1. Quote the exact text to remove
2. Briefly explain why it should be cut (redundant, verbose, unnecessary detail, etc.)

Be direct and brutal. Hemingway would cut the fat without mercy.

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"text": "exact text to remove", "reason": "why to remove it"},
    ...
  ]
}`;
        break;

      case 'emDashes':
        prompt = `Hemingway NEVER used em-dashes. Find all em-dashes (—) in this essay and suggest how to fix them. Options:
1. Replace with a period and split into two sentences
2. Replace with a comma
3. Remove entirely
4. Rewrite the sentence

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"original": "sentence with — em-dash", "fixed": "corrected version", "method": "what you did"},
    ...
  ]
}`;
        break;

      case 'paragraphs':
        prompt = `Analyze this essay's paragraph structure. Suggest:
1. Long paragraphs that should be split (and where)
2. Short paragraphs that should be combined
3. Single-sentence paragraphs that need expansion or merging

Hemingway used short, punchy paragraphs. Apply that principle.

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"paragraph": "first ~50 chars of paragraph", "action": "split/combine/expand", "reason": "why"},
    ...
  ]
}`;
        break;

      case 'styleGuide':
        prompt = `Analyze this essay for style improvements in the Hemingway tradition:
- Simple, direct language
- Short sentences
- Active voice over passive
- Concrete details over abstractions
- No adverbs (especially -ly words)
- No flowery language
- Show, don't tell

Find specific violations and suggest fixes.

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"issue": "passive voice", "original": "text", "fixed": "improved version", "rule": "use active voice"},
    ...
  ]
}`;
        break;

      default:
        return res.status(400).json({ error: 'Invalid suggestion type' });
    }

    // Determine which AI to use based on suggestion type
    // Claude Sonnet 4.5: Deep analysis (style guide)
    // GPT-4o-mini: Simple edits (word cutting, em-dashes, paragraphs)
    const useClaudeForDeepAnalysis = suggestionType === 'styleGuide';

    let content;

    if (useClaudeForDeepAnalysis) {
      // Use Claude Sonnet 4.5 for complex style analysis
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          messages: [{
            role: 'user',
            content: prompt
          }]
        })
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Claude API error:', error);
        return res.status(response.status).json({ error: 'Claude API request failed' });
      }

      const data = await response.json();
      content = data.content[0].text;
    } else {
      // Use GPT-4o-mini for simple editing tasks
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{
            role: 'system',
            content: 'You are a ruthless editor in the style of Ernest Hemingway. Provide editing suggestions in JSON format as requested.'
          }, {
            role: 'user',
            content: prompt
          }],
          temperature: 0.7,
          max_tokens: 4096
        })
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('OpenAI API error:', error);
        return res.status(response.status).json({ error: 'OpenAI API request failed' });
      }

      const data = await response.json();
      content = data.choices[0].message.content;
    }

    // Try to parse as JSON
    let suggestions;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```\n([\s\S]*?)\n```/);
      const jsonText = jsonMatch ? jsonMatch[1] : content;
      suggestions = JSON.parse(jsonText);
    } catch (e) {
      // If not valid JSON, return raw content
      suggestions = { raw: content };
    }

    return res.status(200).json({
      suggestions,
      suggestionType
    });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
