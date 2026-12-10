// Zero-dependency local server: serves the static site and runs /api/* handlers
// the same way Vercel does. Usage: npm start  (reads .env automatically)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

try {
  for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch { /* no .env, fine */ }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon'
};

async function runApi(name, req, res, url) {
  req.query = {};
  for (const k of new Set(url.searchParams.keys())) {
    const v = url.searchParams.getAll(k);
    req.query[k] = v.length > 1 ? v : v[0];
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  req.body = undefined;
  if (raw) { try { req.body = JSON.parse(raw); } catch { req.body = raw; } }

  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(obj));
    return res;
  };

  const file = path.join(root, 'api', `${name}.js`);
  if (name.includes('/') || name.startsWith('_') || !fs.existsSync(file)) {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const mod = await import(pathToFileURL(file).href);
    await mod.default(req, res);
  } catch (err) {
    console.error(err);
    if (!res.writableEnded) res.status(500).json({ error: err.message });
  }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) {
    return runApi(url.pathname.slice(5).replace(/\/$/, ''), req, res, url);
  }
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.join(root, rel);
  const blocked = /^\/(\.|api\/|node_modules|dev-server|package|vercel|\.env)/.test(rel);
  if (!file.startsWith(root + path.sep) || blocked || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404;
    return res.end('Not found');
  }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => {
  console.log(`SlideForge AI running at http://localhost:${PORT}`);
  console.log(process.env.GEMINI_API_KEY ? 'GEMINI_API_KEY: loaded' : 'GEMINI_API_KEY: NOT SET (AI generation will fall back to the local builder)');
});
