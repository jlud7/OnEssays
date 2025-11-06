// Vercel Serverless Function for Text Selection Assistance
// Provides alternatives for selected text or answers questions about it

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;

  if (!CLAUDE_API_KEY) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    const { selectedText, context, suggestionType, prompt } = req.body;

    if (!selectedText || !suggestionType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let systemPrompt = '';
    let userPrompt = '';

    if (suggestionType === 'alternatives') {
      // Provide alternative ways to write the selected text
      systemPrompt = `You are a Hemingway-style editor providing alternative phrasings. Focus on:
- Clear, direct language
- Active voice over passive
- Strong verbs and concrete nouns
- Shorter, punchier alternatives
- Removing unnecessary words

Provide 3-5 distinct alternatives that improve upon the original. Each should be notably different in structure or approach.`;

      userPrompt = `Given this essay context:
"""
${context}
"""

Provide better alternatives for this selected text:
"${selectedText}"

Return ONLY a JSON object in this exact format:
{
  "alternatives": [
    "first alternative",
    "second alternative",
    "third alternative"
  ]
}`;

    } else if (suggestionType === 'question') {
      // Answer a custom question about the selected text
      systemPrompt = `You are a Hemingway-style writing coach. Answer questions about writing with:
- Direct, practical advice
- Specific examples and fixes
- Focus on clarity and impact
- No fluff or abstract theorizing`;

      userPrompt = `Given this essay context:
"""
${context}
"""

The user has selected this text:
"${selectedText}"

And asks: "${prompt}"

Provide a concise, practical answer (2-3 sentences max). Return ONLY a JSON object in this exact format:
{
  "response": "your direct answer here"
}`;
    } else {
      return res.status(400).json({ error: 'Invalid suggestion type' });
    }

    // Call Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 1024,
        temperature: 0.7,
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: userPrompt
        }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API error:', errorText);
      return res.status(response.status).json({ error: 'AI request failed' });
    }

    const data = await response.json();
    const content = data.content[0].text;

    // Parse JSON response
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```\n([\s\S]*?)\n```/);
      const jsonText = jsonMatch ? jsonMatch[1] : content;
      const parsedContent = JSON.parse(jsonText);

      // Return the appropriate response format
      if (suggestionType === 'alternatives') {
        return res.status(200).json({
          alternatives: parsedContent.alternatives || []
        });
      } else {
        return res.status(200).json({
          response: parsedContent.response || ''
        });
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.error('Content:', content);

      // Return a fallback response
      if (suggestionType === 'alternatives') {
        return res.status(200).json({
          alternatives: ['Unable to generate alternatives. Please try again.']
        });
      } else {
        return res.status(200).json({
          response: 'Unable to process your question. Please try again.'
        });
      }
    }

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
