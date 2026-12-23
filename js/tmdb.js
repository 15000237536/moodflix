// tmdb.js: optional TMDB search, used only to find films that are not on our shelf when you log them in the diary.
// The browser never sees a key: requests go to the small proxy in server.mjs, which adds it.
// Posters do not depend on this: every shelf film has its original release poster in assets/posters.
{
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const base = window.MOODFLIX_TMDB_PROXY || (local ? '/api/tmdb' : '');
  const GENRE = { 28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 27: 'Horror', 10402: 'Musical', 9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi', 53: 'Thriller', 10752: 'War' };
  const api = { on: false };
  const get = async p => { const r = await fetch(base + p); if (!r.ok) throw new Error(r.status); return r.json(); };
  api.start = async () => { if (!base) return; try { api.on = (await get('/status')).ready === true; } catch {} document.documentElement.dataset.tmdb = api.on ? 'on' : 'off'; };
  api.search = async q => { try { const r = await get('/search/movie?query=' + encodeURIComponent(q)), have = new Set(MF.movies.map(m => m.title + m.year)); return (r.results || []).map(x => ({ id: x.id, title: String(x.title), year: +String(x.release_date || '').slice(0, 4) || null, genres: (x.genre_ids || []).map(g => GENRE[g]).filter(Boolean) })).filter(x => !have.has(x.title + x.year)).slice(0, 5); } catch { return []; } };
  MF.tmdb = api;
}
