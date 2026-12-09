export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const FIXED_TOKEN = 'AQ.Ab8RN6JTFgtlvbOEBe14qpbiyZqJZJdqXmvhI0xUlUkzD6HuTQ';
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    req.body?.clientApiKey ||
    FIXED_TOKEN
  ).trim();

  const systemInstruction =
    req.body?.systemInstruction || 'You are an expert presentation designer. Return valid JSON only.';
  const prompt = req.body?.prompt || '';
  const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'];

  try {
    let lastStatus = 401;
    let lastErrorMessage = 'Authentication failed for provided token.';

    for (const modelName of modelsToTry) {
      // Try Interactions API first with AQ token
      const interactionAttempt = await callEndpointWithAuth(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        apiKey,
        {
          model: modelName,
          system_instruction: systemInstruction,
          input: prompt,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json'
          }
        }
      );

      if (interactionAttempt.ok) {
        const extracted = extractText(interactionAttempt.data);
        if (extracted && extracted !== '{}') {
          return res.status(200).json({ result: extracted, modelUsed: modelName });
        }
      }

      // Try standard generateContent endpoint
      const genAttempt = await callEndpointWithAuth(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
        apiKey,
        {
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: 'application/json'
          }
        }
      );

      if (genAttempt.ok) {
        const extracted = extractText(genAttempt.data);
        if (extracted && extracted !== '{}') {
          return res.status(200).json({ result: extracted, modelUsed: modelName });
        }
      }

      lastStatus = genAttempt.status || interactionAttempt.status;
      lastErrorMessage = genAttempt.message || interactionAttempt.message;
    }

    return res.status(lastStatus).json({ error: lastErrorMessage });
  } catch (error) {
    return res.status(500).json({
      error: error?.message || 'Failed to reach API.'
    });
  }
}

async function callEndpointWithAuth(endpoint, token, payload) {
  const headerModes = token.startsWith('AQ.')
    ? [
        { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        { 'Content-Type': 'application/json', 'x-goog-api-key': token }
      ]
    : [
        { 'Content-Type': 'application/json', 'x-goog-api-key': token },
        { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
      ];

  let lastStatus = 401;
  let lastMessage = 'Invalid authentication credentials.';

  for (const headers of headerModes) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        return { ok: true, status: 200, data };
      }
      lastStatus = response.status;
      lastMessage = data?.error?.message || `HTTP ${response.status}`;
    } catch (err) {
      lastStatus = 500;
      lastMessage = err?.message || 'Network error';
    }
  }

  return { ok: false, status: lastStatus, message: lastMessage };
}

function extractText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const items = Array.isArray(data?.steps)
    ? data.steps
    : Array.isArray(data?.outputs)
      ? data.outputs
      : [];

  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (typeof item?.text === 'string' && item.text.trim()) {
      return item.text.trim();
    }
    if (Array.isArray(item?.content)) {
      const part = item.content.find((c) => typeof c?.text === 'string' && c.text.trim());
      if (part) return part.text.trim();
    }
  }

  const parts = data?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const combined = parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('').trim();
    if (combined) return combined;
  }

  return '{}';
}
