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
        prompt = `You are a ruthless editor channeling Ernest Hemingway's minimalist style. The essay is ${currentWordCount} words and must be cut to ${targetWordCount} words (remove ${wordsToRemove} words).

HEMINGWAY'S PRINCIPLES:
- Cut ruthlessly. If a word doesn't earn its place, it goes.
- Remove ALL adverbs ending in -ly (quickly, slowly, carefully, etc.)
- Delete filler phrases: "in order to", "the fact that", "it seems that", "kind of", "sort of"
- Eliminate redundancy: Why say "completely finished" when "finished" works?
- Remove weak qualifiers: very, really, quite, rather, somewhat
- Cut unnecessary adjectives: Let nouns and verbs do the work
- Delete throat-clearing phrases at the beginning of sentences

PRIORITY ORDER FOR CUTS:
1. Adverbs and unnecessary adjectives
2. Redundant phrases and filler words
3. Overly detailed descriptions
4. Repetitive ideas stated multiple times
5. Tangential information that doesn't advance the main point

For each suggestion, provide:
- The EXACT text to remove (must match precisely for highlighting)
- A brief, harsh reason (be brutally honest)
- Approximate word count saved

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"text": "exact text to remove", "reason": "why to remove it", "wordsSaved": number},
    ...
  ]
}`;
        break;

      case 'emDashes':
        prompt = `Hemingway despised em-dashes (—). They're crutches for lazy writers who can't commit to proper punctuation. Find and fix EVERY em-dash in this essay.

HEMINGWAY'S RULES FOR EM-DASH ELIMINATION:
1. PERIOD + NEW SENTENCE: When the em-dash separates independent thoughts (most common fix)
2. COMMA: When it's a brief aside or non-essential clause
3. COLON: When introducing a list or elaboration
4. DELETE: When the aside adds nothing of value
5. REWRITE: When the sentence structure is fundamentally flawed

DECISION CRITERIA:
- Can the parts stand alone as sentences? → Use a period
- Is it a quick parenthetical? → Use commas
- Is it elaborating on the previous clause? → Use a colon
- Does it interrupt the flow? → Delete or rewrite
- Never use parentheses as a replacement (Hemingway hated those too)

Find EVERY em-dash and provide:
- The complete sentence containing the em-dash (for precise matching)
- The fixed version with proper punctuation
- Brief explanation of why you chose that method

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"original": "complete sentence with — em-dash", "fixed": "corrected version", "method": "Period/Comma/Colon/Deleted/Rewritten - why"},
    ...
  ]
}`;
        break;

      case 'paragraphs':
        prompt = `Analyze this essay's paragraph structure with Hemingway's eye for rhythm and impact.

HEMINGWAY'S PARAGRAPH PRINCIPLES:
- Short paragraphs create urgency and clarity
- One-sentence paragraphs are powerful when used sparingly
- Each paragraph should have ONE clear idea
- Vary paragraph length for rhythm (like music)
- Break at natural pauses in thought
- No paragraph over 5 sentences unless absolutely necessary
- Dialog gets its own paragraph, always

ANALYSIS REQUIRED:
1. SPLIT: Paragraphs over 5 sentences or containing multiple ideas
   - Identify the exact sentence where the split should occur
   - Mark transition words that signal new thoughts

2. COMBINE: Adjacent short paragraphs that share the same idea
   - Only if they're genuinely related
   - Don't combine just for length

3. STANDALONE: Single-sentence paragraphs that work better alone
   - For emphasis or dramatic effect
   - Opening or closing statements

4. EXPAND: Orphaned fragments that need context
   - Single sentences that confuse rather than emphasize

For each paragraph issue:
- Quote the first 60-80 characters (enough to identify it uniquely)
- Specify the action and WHERE exactly (e.g., "split after 'The rain fell.'")
- Explain the improvement in rhythm and clarity

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"paragraph": "first 60-80 chars of paragraph", "action": "split/combine/expand/standalone", "location": "specific instruction", "reason": "impact on rhythm and clarity"},
    ...
  ]
}`;
        break;

      case 'styleGuide':
        prompt = `Perform a deep Hemingway-style analysis of this essay. Be meticulous and unforgiving.

HEMINGWAY'S CORE STYLE RULES (in priority order):

1. ACTIVE VOICE ALWAYS
   - "Mistakes were made" → "I made mistakes"
   - "The ball was thrown by John" → "John threw the ball"
   - Look for: was, were, been, being + past participle

2. SHOW, DON'T TELL
   - "He was angry" → "He slammed the door"
   - "She was sad" → "Tears rolled down her cheeks"
   - Replace emotional labels with concrete actions

3. KILL THE ADVERBS
   - "He walked quickly" → "He hurried"
   - "She spoke softly" → "She whispered"
   - Find stronger verbs instead of verb + adverb

4. CONCRETE OVER ABSTRACT
   - "The weather was bad" → "Rain hammered the windows"
   - "It was a nice day" → "Sunlight warmed the cobblestones"
   - Use specific, sensory details

5. SHORT SENTENCES WIN
   - Break sentences over 20 words
   - One idea per sentence
   - Vary length for rhythm: short, short, medium, short

6. SIMPLE WORDS
   - "utilize" → "use"
   - "facilitate" → "help"
   - "approximately" → "about"
   - Anglo-Saxon words over Latin derivatives

7. NO FLOWERY LANGUAGE
   - Cut purple prose
   - Remove unnecessary metaphors
   - Delete elaborate descriptions
   - Keep it lean and muscular

8. STRONG VERBS, PRECISE NOUNS
   - "made a decision" → "decided"
   - "had a conversation" → "talked"
   - "took a walk" → "walked"

Find AT LEAST 10 specific violations (there are always more than you think).
For each:
- Quote the EXACT problematic text (for highlighting)
- Provide the fixed version
- Name the specific rule violated
- Rate severity: HIGH (must fix), MEDIUM (should fix), LOW (consider fixing)

Essay:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"issue": "specific problem", "original": "exact text", "fixed": "improved version", "rule": "which Hemingway rule", "severity": "HIGH/MEDIUM/LOW"},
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
