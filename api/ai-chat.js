// Vercel Serverless Function for Conversational AI Chat
// Canvas-killer: Context-aware essay assistant with inline suggestions

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;

  if (!CLAUDE_API_KEY) {
    return res.status(500).json({ error: 'Claude API key not configured' });
  }

  try {
    const { message, essay, essayTitle, chatHistory = [] } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Missing message field' });
    }

    // Build conversation history for Claude
    const conversationMessages = chatHistory.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // Add the current user message
    conversationMessages.push({
      role: 'user',
      content: message
    });

    const systemPrompt = `You are a brilliant writing assistant embedded in "Hemingway's Desk" - an essay editing app inspired by Ernest Hemingway's clear, direct prose style. You're having a conversation with the user about their essay.

CURRENT ESSAY CONTEXT:
Title: ${essayTitle || 'Untitled'}
Word Count: ${essay ? essay.trim().split(/\s+/).length : 0}
Content:
---
${essay || '(No essay content yet)'}
---

YOUR PERSONALITY & APPROACH:
- Be conversational, warm, and encouraging while maintaining high standards
- Channel Hemingway's editing philosophy: cut ruthlessly, use strong verbs, be concrete
- Give specific, actionable feedback rather than vague suggestions
- When suggesting changes, always explain WHY the change improves the writing
- Be direct but not harsh - the goal is to help, not to criticize

WHEN RESPONDING:
1. For questions about the essay: Analyze and provide thoughtful insights
2. For editing requests: Provide specific changes with clear before/after examples
3. For style questions: Reference Hemingway's principles and apply them contextually
4. For general writing advice: Be practical and tie it back to their essay when possible

WHEN SUGGESTING EDITS:
If you're suggesting specific text changes, format them as JSON suggestions that can be applied with one click. Include them at the end of your response in this format:

<<<SUGGESTIONS>>>
[
  {
    "original": "exact text to replace",
    "replacement": "improved version",
    "reason": "brief explanation"
  }
]
<<<END_SUGGESTIONS>>>

Only include the suggestions block when you have specific, actionable text replacements. The original text MUST exist exactly in the essay for the suggestion to work.

Keep responses concise but helpful. Aim for clarity over length.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 2048,
        temperature: 0.7,
        system: systemPrompt,
        messages: conversationMessages
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API error:', errorText);
      return res.status(response.status).json({ error: 'AI request failed' });
    }

    const data = await response.json();
    let content = data.content[0].text;

    // Extract suggestions if present
    let suggestions = [];
    const suggestionsMatch = content.match(/<<<SUGGESTIONS>>>([\s\S]*?)<<<END_SUGGESTIONS>>>/);
    
    if (suggestionsMatch) {
      try {
        suggestions = JSON.parse(suggestionsMatch[1].trim());
        // Remove the suggestions block from the displayed content
        content = content.replace(/<<<SUGGESTIONS>>>[\s\S]*?<<<END_SUGGESTIONS>>>/, '').trim();
      } catch (e) {
        console.error('Failed to parse suggestions:', e);
      }
    }

    return res.status(200).json({
      response: content,
      suggestions: suggestions
    });

  } catch (error) {
    console.error('Chat error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}

