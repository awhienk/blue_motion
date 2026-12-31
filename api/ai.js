export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiKey = String(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();

  if (req.method === 'GET' || (req.body && req.body.action === 'status')) {
    return res.status(200).json({
      ok: true,
      configured: Boolean(apiKey),
      service: 'BiruMotion Managed AI Proxy',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      configured: false,
      message: 'GEMINI_API_KEY belum dikonfigurasi pada environment server Vercel.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const action = body.action || 'json';

    if (action === 'tts') {
      const scriptText = String(body.scriptText || '').trim();
      const voiceId = String(body.voiceId || 'Charon').trim();
      const speakingStyle = String(body.speakingStyle || '').trim();
      if (!scriptText) {
        return res.status(400).json({ ok: false, message: 'Naskah suara kosong.' });
      }
      const prompt = speakingStyle
        ? `${speakingStyle}\n\nBacakan naskah berikut dengan natural:\n${scriptText}`
        : scriptText;

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`;
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceId,
                },
              },
            },
          },
        }),
      });

      if (!upstream.ok) {
        const errText = await upstream.text().catch(() => '');
        return res.status(upstream.status).json({
          ok: false,
          message: `Gemini TTS error (${upstream.status}): ${errText.slice(0, 180)}`,
        });
      }

      const json = await upstream.json();
      const inline = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) {
        return res.status(502).json({ ok: false, message: 'Respons audio kosong dari Gemini TTS.' });
      }

      return res.status(200).json({
        ok: true,
        mimeType: inline.mimeType || 'audio/pcm',
        data: inline.data,
      });
    }

    // Default: JSON text & s.* motion choreography generation
    const promptText = String(body.promptText || '').trim();
    if (!promptText) {
      return res.status(400).json({ ok: false, message: 'promptText kosong.' });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.65,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return res.status(upstream.status).json({
        ok: false,
        message: `Gemini error (${upstream.status}): ${errText.slice(0, 180)}`,
      });
    }

    const json = await upstream.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!text) {
      return res.status(502).json({ ok: false, message: 'Respons kosong dari Gemini.' });
    }

    return res.status(200).json({ ok: true, text });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
