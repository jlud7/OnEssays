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
    const { text, voice = 'Calm_Woman' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Missing text field' });
    }

    // Limit text length to prevent abuse
    if (text.length > 10000) {
      return res.status(400).json({ error: 'Text too long. Maximum 10,000 characters.' });
    }

    // Use the model identifier approach (more reliable than version hashes)
    const createResponse = await fetch('https://api.replicate.com/v1/models/minimax/speech-02-turbo/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Prefer': 'wait'
      },
      body: JSON.stringify({
        input: {
          text: text,
          voice_id: voice,
          speed: 1.0,
          emotion: 'auto'
        }
      })
    });

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error('Replicate API error:', createResponse.status, errorText);
      
      // Parse error for better message
      let errorMessage = 'Failed to generate speech';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.detail || errorData.error || errorMessage;
      } catch (e) {
        // Use raw error text if not JSON
        if (errorText) errorMessage = errorText;
      }
      
      return res.status(createResponse.status).json({ 
        error: errorMessage,
        details: errorText 
      });
    }

    const prediction = await createResponse.json();

    // If the prediction is still processing (didn't complete within wait time)
    if (prediction.status === 'processing' || prediction.status === 'starting') {
      // Poll for completion
      let result = prediction;
      let attempts = 0;
      const maxAttempts = 60; // 60 seconds max wait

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
