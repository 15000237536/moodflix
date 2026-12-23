// Optional local server: serves the site and keeps the TMDB key out of the browser.
//   node server.mjs                        site only, http://localhost:5173
//   TMDB_TOKEN=xxxx node server.mjs        site + real posters (TMDB "API Read Access Token")
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), token = process.env.TMDB_TOKEN, port = process.env.PORT || 5173, api = process.env.TMDB_BASE || 'https://api.themoviedb.org/3';
const type = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8' };
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'), json = (c, o) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (q.method !== 'GET') return json(405, {});
  if (u.pathname === '/api/tmdb/status') return json(200, { ready: !!token });
  // The site only ever asks TMDB to search titles; nothing else is passed through.
  if (u.pathname === '/api/tmdb/search/movie') {            // the only TMDB endpoint the site needs
    if (!token) return json(503, {});
    const p = new URLSearchParams({ query: (u.searchParams.get('query') || '').slice(0, 120), include_adult: 'false' }); if (/^\d{4}$/.test(u.searchParams.get('year') || '')) p.set('year', u.searchParams.get('year'));
    try { const r = await fetch(`${api}/search/movie?${p}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) }); const body = await r.json().catch(() => ({})); return json(r.ok ? 200 : r.status, r.ok ? { results: (body.results || []).slice(0, 20) } : {}); } catch { return json(502, {}); }
  }
  let f; try { f = path.join(root, path.normalize(decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname))); } catch { return json(400, {}); }
  if (!f.startsWith(root + path.sep) || !type[path.extname(f)]) { s.writeHead(404); return s.end('Not found'); }
  try { const b = await readFile(f); s.writeHead(200, { 'content-type': type[path.extname(f)], 'cache-control': /\.(jpg|png|webp|woff2)$/.test(f) ? 'max-age=86400' : 'no-cache' }); s.end(b); } catch { s.writeHead(404); s.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`MOODFLIX: http://localhost:${port}   TMDB: ${token ? 'on' : 'off'}`));
