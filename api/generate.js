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

  const apiKey = (
    process.env.GEMINI_API_KEY ||
    req.body?.clientApiKey ||
    'AQ.Ab8RN6JxPfEtrOsfGqn9JUzXhYUhe9YT1BREQCZiccY-B-jOww'
  ).trim();

  if (!apiKey) {
    return res.status(401).json({ error: 'Gemini API key is missing.' });
  }

  const interactionsEndpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite'];

  try {
    let lastErrorMessage = 'Gemini Interactions API is currently busy.';
    let lastStatus = 503;

    for (const modelName of modelsToTry) {
      const payload = {
        model: modelName,
        system_instruction: req.body?.systemInstruction || 'You are an expert presentation designer.',
        input: req.body?.prompt || '',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json'
        }
      };

      const attempt = await callInteractionWithRetry(interactionsEndpoint, apiKey, payload, 2);

      if (attempt.ok) {
        const rawText = extractInteractionText(attempt.data);
        return res.status(200).json({
          result: rawText,
          modelUsed: modelName,
          interactionId: attempt.data?.id || null
        });
      }

      lastStatus = attempt.status;
      lastErrorMessage = attempt.message;

      const isOverload =
        attempt.status === 429 ||
        attempt.status === 503 ||
        /high demand|overloaded|unavailable|quota|capacity/i.test(attempt.message);

      if (!isOverload) {
        break;
      }
    }

    return res.status(lastStatus).json({ error: lastErrorMessage });
  } catch (error) {
    return res.status(500).json({
      error: error?.message || 'Failed to reach Gemini Interactions API.'
    });
  }
}

async function callInteractionWithRetry(endpoint, apiKey, payload, maxRetries = 2) {
  let lastStatus = 500;
  let lastMessage = 'Request failed';

  for (let retry = 0; retry <= maxRetries; retry++) {
    let response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(payload)
    });

    let data = await response.json().catch(() => ({}));

    if (
      !response.ok &&
      apiKey.startsWith('AQ.') &&
      (response.status === 400 || response.status === 401 || response.status === 403)
    ) {
      const bearerRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload)
      });
      response = bearerRes;
      data = await bearerRes.json().catch(() => ({}));
    }

    if (response.ok) {
      return { ok: true, status: 200, data };
    }

    lastStatus = response.status;
    lastMessage = data?.error?.message || `Interactions API Error (HTTP ${response.status})`;

    const shouldRetry =
      retry < maxRetries &&
      (response.status === 429 ||
        response.status === 500 ||
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504 ||
        /high demand|overloaded|unavailable/i.test(lastMessage));

    if (!shouldRetry) {
      break;
    }

    await new Promise(resolve => setTimeout(resolve, 1200 * (retry + 1)));
  }

  return { ok: false, status: lastStatus, message: lastMessage };
}

function extractInteractionText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text;
  }

  const items = Array.isArray(data?.steps)
    ? data.steps
    : Array.isArray(data?.outputs)
      ? data.outputs
      : [];

  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (typeof item?.text === 'string' && item.text.trim()) {
      return item.text;
    }
    if (Array.isArray(item?.content)) {
      const textPart = item.content.find(c => typeof c?.text === 'string' && c.text.trim());
      if (textPart) return textPart.text;
    }
  }

  return '{}';
}