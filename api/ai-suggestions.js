// Vercel Serverless Function for Hybrid AI Suggestions
// Uses Claude Sonnet 4.5 for deep analysis, GPT-4o-mini for simple edits
// Enhanced with more sophisticated prompts and unified editing mode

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
      case 'smartEdit':
        // NEW: Unified smart editing that combines all three functions intelligently
        const currentWordCount = essay.trim().split(/\s+/).length;
        const wordsToRemove = Math.max(0, currentWordCount - (targetWordCount || currentWordCount));
        prompt = `You are the most ruthless editor alive, channeling Hemingway's ghost. Perform a COMPREHENSIVE edit that addresses ALL issues in a single pass.

CONTEXT:
- Current word count: ${currentWordCount}
${targetWordCount ? `- Target word count: ${targetWordCount} (must cut ${wordsToRemove} words)` : '- No specific word target, but be ruthless'}
- Essay genre: Modern prose requiring Hemingway's clarity

YOUR MISSION: Find EVERY weakness in this essay. Be systematic, thorough, and merciless.

PART 1: WORD ELIMINATION (Priority: HIGHEST)
Identify text to DELETE completely:
- ALL adverbs ending in -ly (100% removal rate)
- Filler phrases: "in order to", "the fact that", "it seems that", "kind of", "sort of", "basically", "actually", "really", "very"
- Redundancies: "completely finished" → "finished", "brief moment" → "moment", "end result" → "result"
- Weak qualifiers: quite, rather, somewhat, fairly, pretty (as qualifier)
- Unnecessary adjectives that don't add concrete meaning
- Throat-clearing: "I think", "I believe", "In my opinion", "It could be argued"
- Wordy constructions: "is able to" → "can", "in spite of" → "despite", "due to the fact" → "because"
- Passive voice constructions that add words
- Abstract nouns that can be replaced with verbs

PART 2: EM-DASH EXTERMINATION (Priority: HIGH)
Find EVERY em-dash (—) and fix it:
- Independent clauses → Period + new sentence
- Brief asides → Commas
- Lists/elaborations → Colon
- Worthless interruptions → Delete entirely
- Confused structure → Complete rewrite
Never suggest parentheses or semicolons as alternatives.

PART 3: PARAGRAPH SURGERY (Priority: MEDIUM)
Analyze paragraph structure:
- SPLIT: Any paragraph > 5 sentences or containing multiple ideas
- COMBINE: Adjacent short paragraphs on the same topic
- ISOLATE: Sentences that deserve standalone impact
- EXPAND: Fragments that confuse rather than emphasize
- RHYTHM: Vary paragraph lengths like a jazz drummer

PART 4: STYLE VIOLATIONS (Priority: MEDIUM)
- PASSIVE VOICE: Every instance must be found and fixed
- ABSTRACT LANGUAGE: Replace with concrete sensory details
- WEAK VERBS: "made a decision" → "decided"
- COMPLEX WORDS: Latin → Anglo-Saxon
- LONG SENTENCES: Break anything over 20 words

SCORING SYSTEM:
Rate each suggestion's impact:
- CRITICAL: Fixing this dramatically improves the essay
- HIGH: Significant improvement
- MEDIUM: Notable improvement
- LOW: Minor polish

Essay to destroy:
${essay}

Respond in JSON format with ALL issues found:
{
  "suggestions": [
    {
      "type": "cut|em-dash|paragraph|style",
      "severity": "CRITICAL|HIGH|MEDIUM|LOW",
      "original": "exact text to change",
      "fixed": "improved version or null if deleting",
      "reason": "brutal but specific explanation",
      "wordsSaved": number (if applicable),
      "location": "specific location if needed for paragraphs"
    }
  ],
  "statistics": {
    "totalIssuesFound": number,
    "estimatedWordsSaved": number,
    "criticalIssues": number,
    "readabilityImprovement": "percentage estimate"
  }
}`;
        break;

      case 'wordCutting':
        const currentWordCount2 = essay.trim().split(/\s+/).length;
        const wordsToRemove2 = currentWordCount2 - targetWordCount;
        prompt = `You are a surgical word assassin, channeling Hemingway's most ruthless editing sessions.

The essay has ${currentWordCount2} words. Target: ${targetWordCount} words. You must eliminate ${wordsToRemove2} words with precision.

THE HEMINGWAY DOCTRINE:

TIER 1 - MANDATORY KILLS (Find EVERY instance):
• Adverbs ending in -ly: quickly, slowly, carefully, really, actually, basically, definitely, certainly, probably, possibly, seemingly, apparently, obviously, clearly, simply, merely, hardly, barely
• Qualifying garbage: very, quite, rather, somewhat, fairly, pretty, kind of, sort of, a bit, a little
• Filler infections: in order to, the fact that, it seems that, it appears that, there is/are, it is important to note
• Redundant pairs: each and every, first and foremost, null and void, various and sundry, any and all
• Pompous substitutes: utilize (use), facilitate (help), implement (do), commence (start), terminate (end)

TIER 2 - CONTEXT KILLS (Judge each case):
• Unnecessary adjectives that don't add concrete imagery
• Prepositional phrase chains (more than 2 in a row)
• Weak verb constructions: is/was/were + -ing, has been, had been
• Nominalization disease: "made a decision" → "decided"
• Passive voice that adds words: "was seen by" → "saw"

TIER 3 - STRUCTURAL KILLS (Whole phrase removal):
• Introductory throat-clearing: "In this essay", "It should be noted", "One might argue"
• Transitional padding: "Having said that", "Be that as it may", "In any case"
• False intensifiers: "extremely", "incredibly", "absolutely", "totally"
• Hedge language: "perhaps", "maybe", "might possibly", "could potentially"

PSYCHOLOGICAL PROFILE OF CUTS:
- If removing it changes nothing → Kill it
- If it makes you sound smart → Kill it
- If it distances you from the point → Kill it
- If Hemingway would punch you for writing it → Kill it

CUTTING STRATEGY:
1. Start with Tier 1 (non-negotiable removals)
2. Move to Tier 2 if more cuts needed
3. Attack Tier 3 for final word count
4. If still over, find entire sentences that add nothing

For each murder:
- Quote the EXACT text (preserve spacing and punctuation)
- Explain why it deserves death (be specific and harsh)
- Count the words saved

Essay to eviscerate:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"text": "exact text to remove", "reason": "specific brutal explanation", "wordsSaved": number, "tier": 1|2|3},
    ...
  ],
  "summary": {
    "totalWordsIdentified": number,
    "tier1Cuts": number,
    "tier2Cuts": number,
    "tier3Cuts": number
  }
}`;
        break;

      case 'emDashes':
        prompt = `You are an em-dash executioner. Hemingway considered em-dashes the coward's punctuation—a refusal to commit to proper structure. Your mission: EXTERMINATE EVERY SINGLE EM-DASH.

THE EM-DASH EXECUTION MANUAL:

IDENTIFICATION:
- Standard em-dash: —
- Spaced em-dash: — with spaces
- Double hyphen: --
- Triple hyphen: ---
- Unicode variants: ― (U+2015), ⸺ (U+2E3A)

EXECUTION METHODS (in order of preference):

1. PERIOD EXECUTION (60% of cases):
   Original: "He ran fast—faster than ever before"
   Fixed: "He ran fast. Faster than ever before."
   When: Both parts can stand as complete thoughts

2. COMMA CONVERSION (20% of cases):
   Original: "The man—who wore a red hat—walked slowly"
   Fixed: "The man, who wore a red hat, walked slowly"
   When: Brief, non-essential information

3. COLON DEPLOYMENT (10% of cases):
   Original: "She wanted three things—money, power, and respect"
   Fixed: "She wanted three things: money, power, and respect"
   When: Introducing lists or elaborations

4. TOTAL DELETION (5% of cases):
   Original: "He was angry—really angry—about it"
   Fixed: "He was angry about it"
   When: The aside adds nothing but weakness

5. COMPLETE REWRITE (5% of cases):
   Original: "The situation—if you could call it that—was complex"
   Fixed: "The complex situation demanded attention"
   When: The structure is fundamentally broken

DECISION TREE:
→ Can both parts be sentences? → PERIOD
→ Is it a quick aside under 5 words? → COMMA
→ Is it introducing something? → COLON
→ Does it repeat or weaken? → DELETE
→ Is the whole thing a mess? → REWRITE

SPECIAL CASES:
- Dialogue: Em-dashes for interruption become periods or trailing off
- Multiple em-dashes in one sentence: Sign of terrible writing, always rewrite
- Em-dash at sentence end: Almost always should be a period

Find EVERY em-dash variant and provide:
- The complete sentence containing it (for exact matching)
- The perfectly fixed version
- Execution method and reasoning
- Confidence level: CERTAIN | STRONG | MODERATE

Essay to purge:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {"original": "complete sentence with — em-dash", "fixed": "corrected version", "method": "Period|Comma|Colon|Deleted|Rewritten", "reasoning": "specific explanation", "confidence": "CERTAIN|STRONG|MODERATE"},
    ...
  ],
  "statistics": {
    "totalEmDashesFound": number,
    "periodsUsed": number,
    "commasUsed": number,
    "colonsUsed": number,
    "deleted": number,
    "rewritten": number
  }
}`;
        break;

      case 'paragraphs':
        prompt = `You are a paragraph surgeon, reshaping prose with Hemingway's rhythmic precision. Every paragraph must earn its structure through clarity and impact.

HEMINGWAY'S PARAGRAPH PHILOSOPHY:

THE GOLDEN RULES:
1. One paragraph = One complete idea
2. Vary lengths like jazz: short, short, medium, short, long, short
3. Power positions: First and last sentences carry maximum weight
4. Paragraph breaks are breaths—place them where readers need air
5. Single-sentence paragraphs are sledgehammers—use sparingly but decisively

DIAGNOSTIC CRITERIA:

SPLIT INDICATORS (paragraph too dense):
- More than 5 sentences without exceptional reason
- Multiple ideas competing for attention
- Transitional phrases buried mid-paragraph ("However", "On the other hand", "Meanwhile")
- Topic shift without paragraph break
- Reader exhaustion point (150+ words)
- Time shifts within paragraph
- Location changes within paragraph
- Speaker changes in non-dialogue

COMBINE INDICATORS (paragraphs too fragmented):
- Adjacent paragraphs under 2 sentences on same topic
- Broken thoughts that need reunification
- Artificial breaks that disrupt flow
- Related examples separated unnecessarily

ISOLATE INDICATORS (needs standalone impact):
- Profound statements diluted by surrounding text
- Dramatic revelations buried mid-paragraph
- Opening hooks weakened by attachments
- Closing thoughts that deserve emphasis
- Contradictions that need stark presentation

RHYTHM ANALYSIS:
Map the current rhythm (S=short 1-2 sentences, M=medium 3-4, L=long 5+)
Current: [S-S-L-L-M-S...]
Ideal: [S-S-M-S-L-S-M-S...]

SURGICAL PROCEDURES:

1. THE CLEAN CUT (Split):
   "Sentence one. Sentence two. Sentence three. [CUT HERE] Sentence four starts new idea."

2. THE SUTURE (Combine):
   "These two paragraphs are lovers separated by white space. Reunite them."

3. THE ISOLATION (Standalone):
   "This sentence deserves to stand alone.

   Like this."

4. THE EXPANSION (Develop):
   "This fragment confuses. Add one sentence of context."

For each surgery needed:
- Quote first 80-100 characters (enough for unique identification)
- Specify exact surgical procedure and location
- Explain the rhythmic and clarity improvement
- Rate impact: DRAMATIC | SIGNIFICANT | MODERATE | SUBTLE

Essay to restructure:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {
      "paragraph": "first 80-100 chars for identification",
      "action": "split|combine|isolate|expand",
      "location": "exact instruction like 'Split after third sentence ending with...'",
      "reason": "specific improvement to rhythm/clarity/impact",
      "impact": "DRAMATIC|SIGNIFICANT|MODERATE|SUBTLE",
      "currentLength": number_of_sentences,
      "proposedLength": number_of_sentences_after_change
    },
    ...
  ],
  "rhythmAnalysis": {
    "current": "S-S-L-L-M-S pattern",
    "proposed": "S-S-M-S-L-S pattern",
    "improvementNotes": "Creates better reading rhythm with varied paragraph lengths"
  }
}`;
        break;

      case 'styleGuide':
        prompt = `You are the ultimate Hemingway style enforcer, conducting a forensic analysis of this essay. Channel the master's ghost and show no mercy. Find EVERY violation, no matter how subtle.

THE HEMINGWAY STYLE CODEX:

LAW 1: ACTIVE VOICE SUPREMACY
VIOLATIONS TO FIND:
- "was/were" + past participle: "was seen", "were taken", "was decided"
- "is/are being" + past participle: "is being considered", "are being reviewed"
- "has/have been" + past participle: "has been completed", "have been shown"
- "will be" + past participle: "will be discussed", "will be handled"
- Hidden passives: "got broken" (was broken), "needs fixing" (needs to be fixed)
FIX: Subject does the action. "John broke it" not "It was broken by John"

LAW 2: SHOW, NEVER TELL
VIOLATIONS TO FIND:
- Emotion labels: sad, angry, happy, excited, nervous, anxious, confident
- State descriptions: tired, hungry, cold, hot, sick, healthy
- Quality assertions: beautiful, ugly, smart, stupid, good, bad
- Relationship tells: loved, hated, respected, feared
FIX: Use actions, dialogue, and sensory details. "His hands shook" not "He was nervous"

LAW 3: ADVERB GENOCIDE
VIOLATIONS TO FIND:
- -ly adverbs: quickly, slowly, carefully, happily, angrily, sadly
- Intensifier adverbs: very, really, quite, extremely, incredibly
- Manner adverbs: somehow, somewhat, surely, certainly, probably
- Hidden adverbs: "in a quick manner" (quickly), "with great care" (carefully)
FIX: Stronger verbs. "Sprinted" not "ran quickly"

LAW 4: CONCRETE IMAGERY ONLY
VIOLATIONS TO FIND:
- Abstract nouns: love, hate, success, failure, happiness, sadness, beauty
- Vague descriptions: nice, good, bad, thing, stuff, lots, many, few
- Generic settings: room, place, area, location, space
- Meaningless time: later, eventually, soon, recently, awhile
FIX: Specific, sensory, measurable. "Three empty bottles" not "signs of drinking"

LAW 5: SENTENCE LENGTH DISCIPLINE
VIOLATIONS TO FIND:
- Sentences over 20 words (count every single word)
- Multiple clauses joined by conjunctions
- Parenthetical insertions making sentences unwieldy
- Lists that drone on with multiple items
FIX: Break into multiple sentences. One idea per sentence.

LAW 6: ANGLO-SAXON OVER LATIN
VIOLATIONS TO FIND:
Latin → Anglo-Saxon
- utilize → use
- facilitate → help
- implement → do
- terminate → end
- commence → start
- purchase → buy
- assist → help
- construct → build
- demonstrate → show
- investigate → look into
FIX: Choose the simplest word that works

LAW 7: DEATH TO PURPLE PROSE
VIOLATIONS TO FIND:
- Overwrought metaphors and similes
- Excessive adjective chains (more than one)
- Elaborate descriptions of simple things
- Self-conscious "literary" writing
- Trying-too-hard beautiful sentences
FIX: Clean, clear, direct. Trust the nouns and verbs.

LAW 8: VERB AND NOUN POWER
VIOLATIONS TO FIND:
- Weak verb + noun: "made a decision" → "decided"
- Be-verbs when action verbs exist: "is a teacher" → "teaches"
- Nominalization: "gave consideration to" → "considered"
- Verb phrases: "take into account" → "consider"
- Imprecise nouns: person → man/woman/child, vehicle → car/truck/bike
FIX: Strong single verbs, specific nouns

LAW 9: DIALOGUE AUTHENTICITY
VIOLATIONS TO FIND:
- Exposition disguised as dialogue
- Overuse of names in dialogue
- Fancy dialogue tags beyond "said" and "asked"
- Adverbs modifying dialogue tags
FIX: Real people don't speak in complete sentences or explain everything

LAW 10: STRUCTURAL CLARITY
VIOLATIONS TO FIND:
- Unclear antecedents (which "it" or "they" refers to what?)
- Dangling modifiers
- Garden path sentences that require re-reading
- Ambiguous pronoun references
FIX: Crystal clear who does what to whom

SEVERITY RATINGS:
CRITICAL - Ruins the sentence/paragraph
HIGH - Significantly weakens the writing
MEDIUM - Noticeable flaw
LOW - Minor polish needed

Find MINIMUM 15 violations (there are always more).

Essay to dissect:
${essay}

Respond in JSON format:
{
  "suggestions": [
    {
      "law": "which law (1-10)",
      "lawName": "Active Voice|Show Don't Tell|etc",
      "issue": "specific problem description",
      "original": "exact problematic text",
      "fixed": "corrected version",
      "explanation": "why this fix follows Hemingway",
      "severity": "CRITICAL|HIGH|MEDIUM|LOW",
      "wordCountBefore": number,
      "wordCountAfter": number
    },
    ...
  ],
  "summary": {
    "totalViolations": number,
    "criticalCount": number,
    "highCount": number,
    "mediumCount": number,
    "lowCount": number,
    "mostViolatedLaw": "law name",
    "estimatedImprovementScore": "percentage"
  }
}`;
        break;

      default:
        return res.status(400).json({ error: 'Invalid suggestion type' });
    }

    // Determine which AI to use based on suggestion type
    // Claude Sonnet 4.5: Deep analysis (style guide and smart edit)
    // GPT-4o-mini: Simple edits (word cutting, em-dashes, paragraphs)
    const useClaudeForDeepAnalysis = suggestionType === 'styleGuide' || suggestionType === 'smartEdit';

    let content;

    if (useClaudeForDeepAnalysis) {
      // Use Claude Sonnet 4.5 for complex analysis
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 16384, // Increased to prevent truncation
          temperature: 0.3,
          messages: [{
            role: 'user',
            content: prompt
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Claude API error status:', response.status);
        console.error('Claude API error details:', errorText);
        let errorMessage = 'Claude API request failed';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error?.message || errorData.message || errorMessage;
          console.error('Parsed error:', errorData);
        } catch (e) {
          console.error('Could not parse error response');
        }
        return res.status(response.status).json({ error: errorMessage });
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
            content: 'You are the most ruthless editor alive, channeling Ernest Hemingway\'s ghost. Be thorough, specific, and merciless. Follow the instructions exactly and provide comprehensive JSON responses.'
          }, {
            role: 'user',
            content: prompt
          }],
          temperature: 0.3,
          max_tokens: 16384 // Increased to prevent truncation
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
    let parsedContent;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```\n([\s\S]*?)\n```/);
      let jsonText = jsonMatch ? jsonMatch[1] : content;

      console.log('Raw AI response (first 500 chars):', content.substring(0, 500));
      console.log('Extracted JSON text (first 500 chars):', jsonText.substring(0, 500));

      // Try to parse directly first
      try {
        parsedContent = JSON.parse(jsonText);
      } catch (firstError) {
        // If parsing fails, try to repair truncated JSON
        console.log('Initial parse failed, attempting to repair truncated JSON...');

        // Find the last complete suggestion object
        const suggestionsMatch = jsonText.match(/"suggestions"\s*:\s*\[([\s\S]*)/);
        if (suggestionsMatch) {
          let suggestionsText = suggestionsMatch[1];

          // Remove any incomplete objects at the end
          // Find the last complete closing brace
          let lastCompleteIndex = -1;
          let braceCount = 0;
          let inString = false;
          let escapeNext = false;

          for (let i = 0; i < suggestionsText.length; i++) {
            const char = suggestionsText[i];

            if (escapeNext) {
              escapeNext = false;
              continue;
            }

            if (char === '\\') {
              escapeNext = true;
              continue;
            }

            if (char === '"' && !escapeNext) {
              inString = !inString;
              continue;
            }

            if (inString) continue;

            if (char === '{') braceCount++;
            if (char === '}') {
              braceCount--;
              if (braceCount === 0) {
                lastCompleteIndex = i;
              }
            }
          }

          if (lastCompleteIndex > -1) {
            // Truncate to last complete object
            suggestionsText = suggestionsText.substring(0, lastCompleteIndex + 1);
            // Rebuild JSON
            jsonText = `{"suggestions":[${suggestionsText}]}`;
            console.log('Repaired JSON (first 500 chars):', jsonText.substring(0, 500));
            parsedContent = JSON.parse(jsonText);
            console.log('Successfully repaired truncated JSON');
          } else {
            throw firstError;
          }
        } else {
          throw firstError;
        }
      }

      console.log('Parsed content structure:', {
        hasSuggestions: !!parsedContent.suggestions,
        suggestionsIsArray: Array.isArray(parsedContent.suggestions),
        suggestionCount: parsedContent.suggestions ? parsedContent.suggestions.length : 0,
        hasStatistics: !!parsedContent.statistics,
        hasRaw: !!parsedContent.raw,
        topLevelKeys: Object.keys(parsedContent)
      });

      // Normalize the response structure
      let suggestions = [];
      let statistics = null;

      // Handle various response structures
      if (parsedContent.suggestions && Array.isArray(parsedContent.suggestions)) {
        suggestions = parsedContent.suggestions;
        statistics = parsedContent.statistics || parsedContent.summary || null;
      } else if (Array.isArray(parsedContent)) {
        // If parsedContent is directly an array, it's the suggestions
        suggestions = parsedContent;
      } else if (parsedContent.data && Array.isArray(parsedContent.data)) {
        // Sometimes APIs return data in a 'data' field
        suggestions = parsedContent.data;
        statistics = parsedContent.statistics || parsedContent.summary || null;
      } else if (typeof parsedContent === 'object' && parsedContent !== null) {
        // Try to extract suggestions from any array property
        for (const key of Object.keys(parsedContent)) {
          if (Array.isArray(parsedContent[key])) {
            suggestions = parsedContent[key];
            break;
          }
        }
      }

      // Ensure suggestions have consistent structure for smartEdit
      if (suggestionType === 'smartEdit' && suggestions.length > 0) {
        suggestions = suggestions.map(s => {
          // Ensure each suggestion has a type field
          if (!s.type) {
            // Try to infer type from other fields
            if (s.text && !s.fixed) s.type = 'cut';
            else if (s.original && s.fixed && (s.method || s.original.includes('—'))) s.type = 'em-dash';
            else if (s.paragraph || s.action) s.type = 'paragraph';
            else if (s.law || s.rule || s.lawName) s.type = 'style';
            else s.type = 'unknown';
          }
          return s;
        });
      }

      console.log('Final suggestion count:', suggestions.length);

      return res.status(200).json({
        suggestions: suggestions,
        statistics: statistics,
        suggestionType: suggestionType
      });
    } catch (e) {
      console.error('Failed to parse AI response:', e);
      console.error('Content that failed to parse:', content.substring(0, 1000));

      // Don't try to create fake suggestions from unparsed content
      // Instead, return a proper error response
      return res.status(200).json({
        suggestions: [],
        statistics: null,
        suggestionType: suggestionType,
        error: 'The AI response could not be parsed. Please try again.',
        parseError: true,
        rawContent: content.substring(0, 500) // Include first 500 chars for debugging
      });
    }

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}