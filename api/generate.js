import { setCors, readBody, generateJson } from './_lib/gemini.js';

// Generic JSON-in/JSON-out Gemini call, used for slide text refinement
// (rewrite / summarize / grammar fix).
export default async function handler(req, res) {
  if (setCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = readBody(req);
  const prompt = String(body.prompt || '').slice(0, 20000);
  if (!prompt) return res.status(400).json({ error: 'Missing "prompt".' });

  const systemInstruction = String(
    body.systemInstruction || 'You are an expert presentation designer. Return valid JSON only.'
  ).slice(0, 8000);

  try {
    const { text, parsed, model } = await generateJson({
      systemInstruction,
      prompt,
      temperature: 0.5,
      maxOutputTokens: 4096,
      budgetMs: 25000
    });
    return res.status(200).json({ result: text, data: parsed, modelUsed: model });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Generation failed.', code: err.code });
  }
}
