// Vercel Serverless Function for Text-to-Speech
// Uses Replicate's MiniMax Speech-02-Turbo model

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;

  if (!REPLICATE_API_TOKEN) {
    return res.status(500).json({ error: 'Replicate API token not configured' });
  }

  try {
    const { text, voice = 'English_CaptivatingStoryteller' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Missing text field' });
    }

    // Limit text length to prevent abuse (MiniMax can handle long text but we'll cap it)
    if (text.length > 10000) {
      return res.status(400).json({ error: 'Text too long. Maximum 10,000 characters.' });
    }

    // Start the prediction
    const createResponse = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Prefer': 'wait' // Wait for the result synchronously (up to 60s)
      },
      body: JSON.stringify({
        version: 'f16a81e6cedeb75586dc7fbec80d03a834a2ecc85eae3da45cef412d2de40a7d',
        input: {
          text: text,
          voice_id: voice,
          speed: 1.0,
          pitch: 0,
          volume: 0,
          bitrate: 128000,
          sample_rate: 24000,
          emotion: 'auto' // Auto-detect emotion from text
        }
      })
    });

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error('Replicate API error:', errorText);
      return res.status(createResponse.status).json({ 
        error: 'Failed to generate speech',
        details: errorText 
      });
    }

    const prediction = await createResponse.json();

    // If the prediction is still processing (didn't complete within wait time)
    if (prediction.status === 'processing' || prediction.status === 'starting') {
      // Poll for completion
      let result = prediction;
      let attempts = 0;
      const maxAttempts = 30; // 30 seconds max wait

      while ((result.status === 'processing' || result.status === 'starting') && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
          headers: {
            'Authorization': `Bearer ${REPLICATE_API_TOKEN}`,
          }
        });
        
        result = await pollResponse.json();
        attempts++;
      }

      if (result.status === 'succeeded') {
        return res.status(200).json({ 
          audioUrl: result.output,
          status: 'succeeded'
        });
      } else if (result.status === 'failed') {
        return res.status(500).json({ 
          error: 'Speech generation failed',
          details: result.error
        });
      } else {
        return res.status(202).json({ 
          status: 'processing',
          predictionId: prediction.id,
          message: 'Speech generation is taking longer than expected. Try again shortly.'
        });
      }
    }

    // If completed immediately
    if (prediction.status === 'succeeded') {
      return res.status(200).json({ 
        audioUrl: prediction.output,
        status: 'succeeded'
      });
    }

    // Handle failure
    if (prediction.status === 'failed') {
      return res.status(500).json({ 
        error: 'Speech generation failed',
        details: prediction.error
      });
    }

    return res.status(200).json(prediction);

  } catch (error) {
    console.error('TTS Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}

// Available voices for the frontend
export const AVAILABLE_VOICES = [
  { id: 'English_CaptivatingStoryteller', name: 'Storyteller', description: 'Warm, engaging narrator voice' },
  { id: 'English_Trustworth_Man', name: 'Trustworthy', description: 'Confident male voice' },
  { id: 'English_CalmWoman', name: 'Calm', description: 'Soothing female voice' },
  { id: 'English_Deep-VoicedGentleman', name: 'Deep Gentleman', description: 'Rich, deep male voice' },
  { id: 'English_GracefulLady', name: 'Graceful Lady', description: 'Elegant female voice' },
  { id: 'English_WiseScholar', name: 'Scholar', description: 'Thoughtful, intellectual tone' },
  { id: 'English_Wiselady', name: 'Wise Lady', description: 'Mature, wise female voice' },
  { id: 'English_PatientMan', name: 'Patient', description: 'Calm, measured male voice' },
  { id: 'English_ConfidentWoman', name: 'Confident', description: 'Strong, assured female voice' },
  { id: 'English_MaturePartner', name: 'Mature', description: 'Professional, mature tone' }
];

