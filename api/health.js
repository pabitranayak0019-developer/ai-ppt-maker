import { setCors, getApiKey, getModels } from './_lib/gemini.js';

export default function handler(req, res) {
  if (setCors(req, res, 'GET,OPTIONS')) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  return res.status(200).json({
    ok: true,
    apiKeyConfigured: Boolean(getApiKey()),
    models: getModels()
  });
}
