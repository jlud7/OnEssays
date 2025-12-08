// Vercel Serverless Function for Selection Assistant
// Provides alternatives and AI responses for selected text

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

  if (!OPENAI_API_KEY) {
    return res.status(500).json({ error: 'OpenAI API key not configured' });
  }

  try {
    const { selectedText, context, suggestionType, prompt } = req.body;

    if (!selectedText) {
      return res.status(400).json({ error: 'Missing selectedText field' });
    }

    let systemPrompt = '';
    let userPrompt = '';

    if (suggestionType === 'alternatives') {
      // Generate alternative phrasings
      systemPrompt = `You are a writing assistant specializing in Hemingway-style prose: clear, direct, and powerful. 
Generate exactly 3 alternative ways to express the given text. Each alternative should:
- Be more concise or impactful than the original
- Use strong verbs and concrete nouns
- Avoid adverbs and unnecessary adjectives
- Maintain the original meaning

Return ONLY a JSON array of 3 strings, no explanation. Example: ["Alternative 1", "Alternative 2", "Alternative 3"]`;

      userPrompt = `Selected text: "${selectedText}"

${context ? `Context (surrounding essay): "${context.substring(0, 500)}..."` : ''}

Generate 3 alternatives:`;
    } else if (suggestionType === 'question') {
      // Answer a question about the selected text
      systemPrompt = `You are a helpful writing assistant. The user has selected some text from their essay and wants to ask you about it. 
Be concise, helpful, and specific. If they're asking for improvements, channel Hemingway's editing philosophy: cut ruthlessly, use strong verbs, be concrete.`;

      userPrompt = `Selected text: "${selectedText}"

${context ? `Full essay context: "${context.substring(0, 1000)}..."` : ''}

User's question: ${prompt}`;
    } else {
      return res.status(400).json({ error: 'Invalid suggestionType. Use "alternatives" or "question".' });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI API error:', error);
      return res.status(response.status).json({ error: 'AI request failed' });
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    if (suggestionType === 'alternatives') {
      // Parse the JSON array of alternatives
      try {
        // Try to extract JSON array from the response
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const alternatives = JSON.parse(jsonMatch[0]);
          return res.status(200).json({ alternatives });
        } else {
          // If no JSON array, split by newlines and clean up
          const lines = content.split('\n').filter(line => line.trim());
          const alternatives = lines.map(line => 
            line.replace(/^[\d\.\-\*]+\s*/, '').replace(/^["']|["']$/g, '').trim()
          ).filter(line => line.length > 0).slice(0, 3);
          return res.status(200).json({ alternatives });
        }
      } catch (e) {
        console.error('Failed to parse alternatives:', e);
        return res.status(200).json({ alternatives: [content] });
      }
    } else {
      // Return the response for questions
      return res.status(200).json({ response: content });
    }

  } catch (error) {
    console.error('Selection assist error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}

