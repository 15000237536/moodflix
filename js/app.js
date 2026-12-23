// app.js: routing, page transitions, language, shared buttons, file saving.
{
  const { $, $$, T, store, esc } = MF;
  const PAGES = ['home', 'discover', 'my-cinema', 'my-diary', 'weekly-report', 'about'];
  const draw = { home: MF.home.render, discover: () => { MF.assistant.render(); MF.library.controls(); }, 'my-cinema': MF.cinema.render, 'my-diary': MF.diary.render, 'weekly-report': MF.report.render, about };
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  let page = '';
  function show(p, first) {
    page = p; document.body.dataset.page = p; if (p !== 'my-cinema') ['bg', 'fg', 'acc'].forEach(k => document.body.style.removeProperty('--t-' + k));
    PAGES.forEach(x => ($('#p-' + x).hidden = x !== p));
    $$('nav a').forEach(a => a.getAttribute('href') === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $$('dialog[open]').forEach(d => d.close());
    refresh();
    const el = $('#p-' + p); el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');   // each page has its own entrance
    if (first !== true) scrollTo(0, 0);
  }
  function route(first) {
    const h = location.hash.slice(1), p = PAGES.includes(h) ? h : 'home';
    if (p === page) return refresh();
    if (first === true || still()) return show(p, first);
    const g = $('#gate'); g.classList.remove('run'); void g.offsetWidth; g.classList.add('run');   // a short film-gate flicker between rooms
    setTimeout(() => show(p), 180);
  }
  const refresh = () => draw[page]();

  function setLang(l) { document.documentElement.dataset.lang = l; document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'; $('#lang').textContent = l === 'zh' ? 'EN' : '中文'; $('#say').placeholder = MF.pick('Or tell the attendant: tired, but nothing boring, under 90 minutes', '或者直接告诉售票员：今天很累，但不想看无聊的，90分钟以内'); }

  function about() {
    const W = MF.engine.WEIGHTS, mx = Math.max(...Object.values(W));
    $('#weights').innerHTML = Object.entries(W).map(([k, w]) => `<div><span>${T(...MF.engine.PARTS[k])}</span><i><b style="width:${w * 100 / mx}%"></b></i><em>${Math.round(w * 100)}%</em></div>`).join('');
    $('#tm-state').innerHTML = MF.tmdb.on ? T('TMDB is connected: when you log a film that is not on our shelf, the diary can search TMDB for it.', 'TMDB 已连接：在日记里记录片库以外的电影时，可以搜索 TMDB。') : T('TMDB is not connected. Everything still works; the diary simply cannot search for films beyond our shelf.', '当前未连接 TMDB。网站一切照常，只是日记里不能搜索片库以外的电影。');
    $('#counts').innerHTML = T(`This browser holds ${store.read('records', []).length} diary entries and ${store.saved().length} saved films.`, `此浏览器中保存了 ${store.read('records', []).length} 条日记和 ${store.saved().length} 部收藏。`);
    $('#n-films').textContent = $('#n-films-zh').textContent = MF.movies.length;
  }

  // ---- one listener for the buttons that appear everywhere
  document.addEventListener('click', e => {
    const j = e.target.closest('[data-jump]'); if (j) { e.preventDefault(); $('#' + j.dataset.jump)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); return; }
    const b = e.target.closest('[data-film],[data-save],[data-log],[data-similar],[data-edit],[data-del],[data-close],[data-sample],#spin'); if (!b) { if (e.target.tagName === 'DIALOG' && e.target.id === 'card') e.target.close(); return; }
    const d = b.dataset;
    if (b.id === 'spin') MF.library.spin();
    else if ('close' in d) b.closest('dialog').close();
    else if ('film' in d) MF.library.open(d.film);
    else if ('save' in d) { const on = store.toggleSaved(d.save), m = MF.film(d.save); $$(`[data-save="${d.save}"]`).forEach(x => (x.innerHTML = on ? T('Saved', '已收藏') : T('Save film', '收藏'))); MF.toast(on ? T(`${esc(m.title)} is on your saved reel.`, `《${esc(m.titleZh)}》已加入收藏。`) : T(`${esc(m.title)} was removed from your saved reel.`, `已取消收藏《${esc(m.titleZh)}》。`)); }
    else if ('log' in d) { $('#card').open && $('#card').close(); MF.diary.open(d.log); }
    else if ('similar' in d) { $('#card').open && $('#card').close(); MF.assistant.similar(d.similar); }
    else if ('edit' in d) MF.diary.open(null, d.edit);
    else if ('del' in d) MF.diary.remove(d.del);
    else if ('sample' in d) { MF.report.reset(); d.sample === 'on' ? store.startSample() : store.stopSample(); }
  });
  store.onChange(w => { if (page === 'discover' && w !== 'records') { if (w === 'saved') MF.library.render(); return; } if ((page === 'home' || page === 'my-cinema') && w === 'saved') return; refresh(); });

  // ---- saving a file: the hosted page asks its viewer, a local copy downloads directly
  const hosted = 'claude' in window;
  let dl = null;
  MF.canSave = !hosted && location.protocol.startsWith('http');
  MF.saveFile = async (filename, data) => {
    if (dl) { try { await dl.save({ filename, data }); } catch { MF.toast(T('The file was not saved.', '文件没有保存。')); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  if (hosted) Promise.resolve(window.claude.use?.('downloads')).then(x => { if (x) { dl = x; MF.canSave = true; if (page === 'my-cinema') refresh(); } }).catch(() => {});

  $('#lang').onclick = () => { const l = MF.lang() === 'zh' ? 'en' : 'zh'; store.write('lang', l); setLang(l); refresh(); };
  $('#b-copy').onclick = async () => { const t = store.backup(); $('#b-text').value = t; try { await navigator.clipboard.writeText(t); $('#b-msg').innerHTML = T('Backup copied. Keep it somewhere safe.', '备份已复制，请妥善保存。'); } catch { $('#b-text').select(); $('#b-msg').innerHTML = T('Select the text above and copy it.', '请选中上面的文字并复制。'); } };
  $('#b-load').onclick = () => { try { const n = store.restore($('#b-text').value); $('#b-msg').innerHTML = T(`Restored ${n} diary entries.`, `已恢复 ${n} 条日记。`); } catch { $('#b-msg').innerHTML = T('That text is not a MOODFLIX backup. Paste the whole backup, starting with {"app":"moodflix".', '这不是 MOODFLIX 备份。请粘贴完整备份，以 {"app":"moodflix" 开头。'); } };
  $('#b-clear').onclick = () => $('#sure').showModal();
  $('#sure-yes').onclick = () => { store.clear(); MF.assistant.reset(); MF.toast(T('Everything on this device was deleted.', '本机数据已全部删除。')); };

  setLang(store.read('lang', 'en')); MF.assistant.bind(); MF.diary.bind();
  addEventListener('hashchange', route); route(true); MF.tmdb.start();
  let rw; addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => page === 'my-diary' && refresh(), 250); });
}
