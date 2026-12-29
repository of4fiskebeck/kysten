// Liten lokal server: npm start. Uten ANTHROPIC_API_KEY svarer /api/ai at nøkkelen mangler.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import handler from '../api/ai.js';

const root = new URL('../public/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/api/ai') {
    let body = '';
    for await (const c of req) body += c;
    try { req.body = JSON.parse(body); } catch {}
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
    return handler(req, res);
  }
  try {
    const file = join(root, normalize(path === '/' ? 'index.html' : path));
    const data = await readFile(file);
    res.setHeader('content-type', (types[extname(file)] || 'application/octet-stream') + '; charset=utf-8');
    res.end(data);
  } catch { res.statusCode = 404; res.end('Ikke funnet'); }
}).listen(process.env.PORT || 3000, '127.0.0.1', () => console.log('http://localhost:' + (process.env.PORT || 3000)));
