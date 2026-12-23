// library.js: the shelf (search and filters), the film card dialog, and the reel roulette.
{
  const { $, $$, T, tr, V, esc, store, engine, film, cover, pick } = MF;
  const F = { q: '', genre: '', mood: '', saved: false };
  function render() {
    const q = F.q.toLowerCase();
    const l = MF.movies.filter(m => (!F.genre || m.genres.includes(F.genre)) && (!F.mood || m.moods.includes(F.mood)) && (!F.saved || store.isSaved(m.id)) && (!q || [m.title, m.originalTitle, m.titleZh, m.director, MF.director.zhName(m.director), m.year].join(' ').toLowerCase().includes(q)));
    $('#shelf').innerHTML = l.map(m => MF.filmButton(m, store.isSaved(m.id) ? ' · ' + T('saved', '已收藏') : '')).join('') || `<p class="none">${T('Nothing on the shelf matches. Clear a filter or try the director’s name.', '没有符合条件的电影。去掉一个筛选，或试试导演的名字。')}</p>`;
    $('#shelf-n').innerHTML = T(`${l.length} ${l.length === 1 ? 'film' : 'films'}`, `${l.length} 部`);
  }
  const sel = (id, g, all, cur) => `<select id="${id}" aria-label="${all[0]}"><option value="">${pick(...all)}</option>${Object.keys(V[g]).map(k => `<option value="${k}" ${cur === k ? 'selected' : ''}>${MF.trPick(g, k)}</option>`).join('')}</select>`;
  function controls() {
    $('#shelf-f').innerHTML = `<input id="shelf-q" type="search" aria-label="Search" placeholder="${pick('Title, director or year', '片名、导演或年份')}" value="${esc(F.q)}">${sel('shelf-g', 'genres', ['All genres', '全部类型'], F.genre)}${sel('shelf-m', 'filmMoods', ['Any mood', '任何心情'], F.mood)}<label class="chip"><input type="checkbox" id="shelf-s" ${F.saved ? 'checked' : ''}><span>${T('Saved only', '只看收藏')}</span></label><span id="shelf-n" aria-live="polite"></span>`;
    $('#shelf-q').oninput = e => { F.q = e.target.value; render(); }; $('#shelf-g').onchange = e => { F.genre = e.target.value; render(); }; $('#shelf-m').onchange = e => { F.mood = e.target.value; render(); }; $('#shelf-s').onchange = e => { F.saved = e.target.checked; render(); };
    render();
  }

  function open(id) {
    const m = film(id); if (!m) return;
    const d = $('#card'), logs = store.records().filter(r => r.filmId === id), more = MF.director.works(m.director).filter(x => x.id !== id);
    const tag = (g, a) => a.map(x => `<span class="tag">${tr(g, x)}</span>`).join('');
    d.innerHTML = `<button class="x" data-close type="button" aria-label="Close">${T('Close', '关闭')}</button>
      <div class="card-in"><div class="card-cv">${cover(m)}</div><div class="card-tx">
        <p class="kicker">${m.year} · ${T(esc(m.director), esc(MF.director.zhName(m.director)))}</p>
        <h2>${esc(m.title)}</h2><p class="zh-t">${esc(m.titleZh)}${m.originalTitle !== m.title && m.originalTitle !== m.titleZh ? ' · ' + esc(m.originalTitle) : ''}</p><p class="meta">${MF.meta(m)}</p>
        <p class="syn">${T(esc(m.synopsis), esc(m.synopsisZh))}</p>
        <dl><dt>${T('Genre', '类型')}</dt><dd>${tag('genres', m.genres)}</dd><dt>${T('Good for', '适合心情')}</dt><dd>${tag('filmMoods', m.moods)}</dd><dt>${T('Pace', '节奏')}</dt><dd>${tag('pace', [m.pace])}</dd><dt>${T('Atmosphere', '氛围')}</dt><dd>${tag('atmosphere', m.atmosphere)}</dd><dt>${T('Themes', '主题')}</dt><dd>${tag('themes', m.themes)}</dd></dl>
        ${MF.sound(m)}
        ${logs.length ? `<p class="logged">${T('In your diary', '日记里有记录')}: ${logs.map(r => MF.fmt(r.date)).join(', ')}</p>` : ''}
        <div class="row">${MF.saveBtn(id, 'btn red')}<button class="btn" data-log="${id}" type="button">${T('Add to my diary', '记进日记')}</button><button class="btn line dark" data-similar="${id}" type="button">${T('Find similar films', '找相似的电影')}</button></div>
        <p class="fine">${T('Year, director and length are facts. Mood, pace, atmosphere, soundtrack and theme tags are our own editorial notes.', '年份、导演、片长为事实信息；情绪、节奏、氛围、配乐和主题为我们自己的编辑标签。')}</p>
      </div></div>
      ${more.length ? `<section class="card-more"><h3>${T(`More by ${esc(m.director)}`, `${esc(MF.director.zhName(m.director))}的其他作品`)}</h3><div class="mini">${more.map(x => `<button class="film" data-film="${x.id}" type="button">${cover(x)}<span>${x.year}</span></button>`).join('')}</div></section>` : ''}
      <section class="card-more"><h3>${T('Similar films', '相似的电影')}</h3><div class="mini">${engine.similar(id, 5).map(x => `<button class="film" data-film="${x.film.id}" type="button">${cover(x.film)}<span>${T(esc(x.film.title), esc(x.film.titleZh))}</span></button>`).join('')}</div></section>`;
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }

  // ---- reel roulette: a random film from the shelf, never one already in the diary
  let spinning = false;
  function spin() {
    if (spinning) return; spinning = true;
    const seen = new Set(store.records().map(r => r.filmId)), pool = MF.movies.filter(m => !seen.has(m.id)), list = pool.length ? pool : MF.movies;
    const win = list[Math.floor(Math.random() * list.length)], reel = [...Array(14)].map(() => list[Math.floor(Math.random() * list.length)]).concat(win);
    const box = $('#roulette'); box.hidden = false;
    box.innerHTML = `<div class="gate"><div class="strip">${reel.map(m => `<div class="frame">${cover(m)}</div>`).join('')}</div></div><div class="pick" hidden></div>`;
    const strip = $('.strip', box), h = () => $('.frame', box).offsetHeight, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    requestAnimationFrame(() => { strip.style.transition = still ? 'none' : 'transform 2.2s cubic-bezier(.12,.7,.18,1)'; strip.style.transform = `translateY(-${(reel.length - 1) * h()}px)`; });
    setTimeout(() => {
      spinning = false; const p = $('.pick', box); p.hidden = false;
      p.innerHTML = `<p class="kicker">${T('The reel stopped on', '胶片停在了')}</p><h3>${MF.titles(win)}</h3><p class="meta">${MF.meta(win)}</p><p>${T(esc(win.synopsis), esc(win.synopsisZh))}</p><div class="row">${MF.saveBtn(win.id, 'btn small gold')}<button class="btn small line" data-film="${win.id}" type="button">${T('Full details', '完整详情')}</button><button class="btn small line" id="spin-again" type="button">${T('Spin again', '再转一次')}</button></div>`;
      $('#spin-again').onclick = spin;
    }, still ? 50 : 2300);
  }
  MF.library = { render, controls, open, spin };
}
