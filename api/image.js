import { setCors } from './_lib/gemini.js';

// Finds a real, topic-related photo and returns it as a base64 data URL (so it can be
// embedded straight into the exported PPTX/PDF with no CORS problems).
//   1) Pexels  — if PEXELS_API_KEY is set (free key, best quality stock photos)
//   2) Wikimedia Commons — no key needed (real photos, CC licensed, credit returned)
const UA = 'AI-PPT-Maker/1.1 (https://vercel.com; slide image lookup)';
const MAX_BYTES = 2.5 * 1024 * 1024;
const COMMONS = process.env.COMMONS_API_BASE || 'https://commons.wikimedia.org/w/api.php';
const PEXELS = process.env.PEXELS_API_BASE || 'https://api.pexels.com/v1/search';

const stripHtml = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function getJson(url, headers = {}, ms = 8000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: c.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; } finally { clearTimeout(t); }
}

async function searchPexels(q) {
  const key = (process.env.PEXELS_API_KEY || '').trim();
  if (!key) return [];
  const data = await getJson(`${PEXELS}?query=${encodeURIComponent(q)}&per_page=5&orientation=landscape&size=medium`, { Authorization: key });
  return (data?.photos || []).map((p) => ({
    url: p.src?.large || p.src?.medium,
    credit: `Photo: ${p.photographer || 'Pexels'} / Pexels`,
    pageUrl: p.url,
    source: 'pexels'
  })).filter((p) => p.url);
}

async function searchCommons(q) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: '6',
    gsrsearch: `${q} filetype:bitmap`, gsrlimit: '12', prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1280'
  });
  const data = await getJson(`${COMMONS}?${params}`);
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return pages.map((p) => {
    const ii = p.imageinfo?.[0];
    if (!ii || !/^image\/(jpeg|png)$/.test(ii.mime || '')) return null;
    if ((ii.width || 0) < 900 || (ii.height || 0) < 500 || ii.width < ii.height) return null; // landscape, decent size
    const meta = ii.extmetadata || {};
    const artist = stripHtml(meta.Artist?.value).slice(0, 60) || 'Wikimedia Commons';
    const lic = stripHtml(meta.LicenseShortName?.value) || '';
    return {
      url: ii.thumburl || ii.url,
      credit: `Photo: ${artist}${lic ? ` (${lic})` : ''} via Wikimedia Commons`,
      pageUrl: ii.descriptionurl,
      source: 'commons'
    };
  }).filter(Boolean);
}

async function download(url) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 10000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: c.signal });
    const type = (r.headers.get('content-type') || '').split(';')[0];
    if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_BYTES || buf.length < 5000) return null;
    return `data:${type};base64,${buf.toString('base64')}`;
  } catch { return null; } finally { clearTimeout(t); }
}

export default async function handler(req, res) {
  if (setCors(req, res, 'GET,OPTIONS')) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const raw = req.query?.q;
  const queries = (Array.isArray(raw) ? raw : [raw])
    .map((q) => String(q || '').replace(/\s+/g, ' ').trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 3);
  if (!queries.length) return res.status(400).json({ error: 'Missing "q".' });

  const deadline = Date.now() + 22000;
  for (const q of queries) {
    for (const search of [searchPexels, searchCommons]) {
      if (Date.now() > deadline) break;
      const results = await search(q);
      for (const hit of results.slice(0, 3)) {
        const dataUrl = await download(hit.url);
        if (dataUrl) {
          res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
          return res.status(200).json({ dataUrl, credit: hit.credit, pageUrl: hit.pageUrl, source: hit.source, query: q });
        }
      }
    }
  }
  return res.status(404).json({ error: 'No suitable photo found.' });
}
