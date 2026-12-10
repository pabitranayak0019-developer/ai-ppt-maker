// Shared helpers for the serverless API routes.
// Files/folders starting with "_" inside /api are NOT deployed as routes by Vercel.

const API_BASE = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';

export const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];

export function getModels() {
  const fromEnv = (process.env.GEMINI_MODELS || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

export function getApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim().replace(/^["']|["']$/g, '');
}

export function setCors(req, res, methods = 'POST,OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

// Vercel parses JSON bodies for us, but be defensive about string bodies.
export function readBody(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === 'string') {
    try { return JSON.parse(b); } catch { return {}; }
  }
  return b;
}

export function extractText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts
      .filter((p) => !p?.thought)
      .map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim();
  }
  return '';
}

export function parseJsonObject(str) {
  try {
    const cleaned = String(str || '').replace(/```json/gi, '').replace(/```/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function post(url, headers, body, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Calls Gemini generateContent, trying each configured model in turn until one
 * returns usable text, all within `budgetMs` (must stay under the function's maxDuration).
 * Returns { text, model } or throws an Error with .status.
 */
export async function generateJson({
  systemInstruction,
  prompt,
  temperature = 0.7,
  maxOutputTokens = 32768,
  budgetMs = 52000,
  validate = null
}) {
  const key = getApiKey();
  if (!key) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.status = 503;
    err.code = 'NO_API_KEY';
    throw err;
  }

  const deadline = Date.now() + budgetMs;
  const models = getModels();
  let lastError = 'Gemini request failed.';
  let lastStatus = 502;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const remaining = deadline - Date.now();
    if (remaining < 3000) break;
    // Give the first model most of the budget, leave a slice for fallbacks.
    const slice = i === models.length - 1 ? remaining : Math.max(remaining * 0.65, 8000);

    const url = `${API_BASE}/models/${encodeURIComponent(model)}:generateContent`;
    const body = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature, maxOutputTokens, responseMimeType: 'application/json' }
    };
    // API keys go in x-goog-api-key. If Google rejects that (401/403) try the key as a
    // query parameter, then as a Bearer token, so every key format Google issues works.
    const attempts = [
      { url, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key } },
      { url: `${url}?key=${encodeURIComponent(key)}`, headers: { 'Content-Type': 'application/json' } },
      { url, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` } }
    ];

    try {
      let r = null;
      let firstAuthError = '';
      for (const at of attempts) {
        const remainingNow = deadline - Date.now();
        if (remainingNow < 2000) break;
        r = await post(at.url, at.headers, body, Math.min(slice, remainingNow));
        if (r.status !== 401 && r.status !== 403) break;
        if (!firstAuthError) firstAuthError = r.data?.error?.message || '';
      }
      if (r && r.ok) {
        const text = extractText(r.data);
        const parsed = text ? parseJsonObject(text) : null;
        if (parsed && (!validate || validate(parsed))) {
          return { text, parsed, model };
        }
        lastError = `Model ${model} returned unusable output.`;
        lastStatus = 502;
        continue;
      }
      lastStatus = r ? r.status : 502;
      lastError = r?.data?.error?.message || `HTTP ${lastStatus} from ${model}`;
      if (lastStatus === 401 || lastStatus === 403) {
        lastError = `Gemini rejected the API key (${firstAuthError || lastError}). Create a new key at aistudio.google.com/apikey and update GEMINI_API_KEY.`;
        break; // bad key: other models will fail the same way
      }
    } catch (e) {
      lastStatus = e?.name === 'AbortError' ? 504 : 502;
      lastError = e?.name === 'AbortError' ? `Model ${model} timed out.` : (e?.message || 'Network error');
    }
  }

  const err = new Error(lastError);
  err.status = lastStatus;
  throw err;
}
