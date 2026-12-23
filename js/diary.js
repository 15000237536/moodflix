// diary.js: The Film Journal. Create, read, update, delete, stored in LocalStorage.
// Two ways to look through it: a film-strip timeline and a journal you page through.
// Soundtrack is not something you fill in: it is read from the film's own notes and hidden when there are none.
// Older entries that still carry a hand-typed soundtrack keep it untouched, but it is never shown or counted.
{
  const { $, $$, T, tr, V, esc, store, film, cover, own, fmt, today, pick } = MF;
  const F = { sort: 'new', fav: false, view: store.read('diaryView', 'strip'), sel: null, page: 0 };
  const chip = (type, name, v, l, on) => `<label class="chip"><input type="${type}" name="${name}" id="${name}-${v.replace(/\W+/g, '')}" value="${esc(v)}" ${on ? 'checked' : ''}><span>${l}</span></label>`;
  const group = (type, name, g, on = [], extra = []) => `<div class="chips">${[...Object.keys(V[g]), ...extra.filter(x => x && !V[g][x])].map(v => chip(type, name, v, tr(g, v), on.includes(v))).join('')}</div>`;
  const stamp = d => `'${d.slice(2, 4)} ${d.slice(5, 7)} ${d.slice(8, 10)}`;
  const list = () => { const all = store.records(); let l = all.filter(r => !F.fav || r.favorite); if (F.sort === 'old') l.reverse(); if (F.sort === 'top') l.sort((a, b) => b.rating - a.rating); return { all, l }; };

  function entry(r, cls = '') {
    const m = film(r.filmId);
    return `<article class="entry ${cls}" data-id="${r.id}">
      <div class="polaroid">${m ? `<button class="film" data-film="${m.id}" type="button">${cover(m)}</button>` : own(r)}<span class="tape"></span></div>
      <div class="e-tx">
        <p class="date"><time datetime="${r.date}">${fmt(r.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</time>${r.favorite ? `<span class="fav">${T('Favourite', '最爱')}</span>` : ''}</p>
        <h3>${T(esc(r.title), esc(r.titleZh || r.title))}</h3>${m ? `<p class="meta">${m.year} · ${T(esc(m.director), esc(MF.director.zhName(m.director)))}</p>` : r.year ? `<p class="meta">${r.year}</p>` : ''}${MF.reels(r.rating)}
        ${r.moodBefore || r.feelings.length ? `<p class="arc">${r.moodBefore ? `<span>${T('Came in', '看之前')} <b>${tr('moods', r.moodBefore)}</b></span>` : ''}${r.moodBefore && r.feelings.length ? '<i>→</i>' : ''}${r.feelings.length ? `<span>${T('left', '看完后')} <b>${r.feelings.map(f => tr('feelings', f)).join(', ')}</b></span>` : ''}</p>` : ''}
        ${r.review ? `<p class="hand">${esc(r.review)}</p>` : ''}
        ${MF.sound(m)}
        <div class="acts"><button type="button" data-edit="${r.id}">${T('Edit', '编辑')}</button><button type="button" data-del="${r.id}">${T('Delete', '删除')}</button></div>
      </div></article>`;
  }

  function render() {
    const { all, l } = list();
    $('#sample-note-d').hidden = !store.sampling;
    $('#diary-bar').hidden = !all.length; $('#diary-empty').hidden = !!all.length;
    if (all.length) {
      const favs = all.filter(r => r.favorite).length;
      $('#diary-bar').innerHTML = `<div class="views" role="tablist">${[['strip', 'Film strip', '胶片时间轴'], ['journal', 'Journal', '手账本']].map(([k, a, b]) => `<button type="button" role="tab" data-view="${k}" aria-selected="${F.view === k}">${T(a, b)}</button>`).join('')}</div>
        <p>${T(`${all.length} ${all.length === 1 ? 'film' : 'films'}, ${favs} ${favs === 1 ? 'favourite' : 'favourites'}`, `已记录 ${all.length} 部，最爱 ${favs} 部`)}</p>
        <label class="chip"><input type="checkbox" id="d-fav" ${F.fav ? 'checked' : ''}><span>${T('Favourites only', '只看最爱')}</span></label>
        <select id="d-sort" aria-label="Sort">${[['new', 'Newest first', '最近的在前'], ['old', 'Oldest first', '最早的在前'], ['top', 'Highest rated', '评分最高']].map(([v, a, b]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${pick(a, b)}</option>`).join('')}</select>`;
      $('#d-fav').onchange = e => { F.fav = e.target.checked; F.page = 0; render(); }; $('#d-sort').onchange = e => { F.sort = e.target.value; F.page = 0; render(); };
    }
    const el = $('#entries'); el.dataset.view = F.view;
    if (!l.length) { el.innerHTML = all.length ? `<p class="none">${T('No favourites yet.', '还没有最爱。')}</p>` : ''; return; }
    if (F.view === 'strip') {
      if (!l.some(r => r.id === F.sel)) F.sel = l[0].id;
      el.innerHTML = `<div class="filmstrip" tabindex="0" aria-label="Film strip">${l.map((r, i) => { const m = film(r.filmId); return `<button type="button" class="frame ${r.id === F.sel ? 'on' : ''}" data-rec="${r.id}" style="--d:${Math.min(i, 12) * 60}ms" aria-label="${esc(r.title)}, ${r.date}"><span class="fno">${l.length - i}<small>A</small></span>${m ? cover(m) : own(r)}<span class="stamp">${stamp(r.date)}</span></button>`; }).join('')}</div>
        <div class="contact">${entry(l.find(r => r.id === F.sel), 'print')}</div>`;
    } else {
      const per = innerWidth < 760 ? 1 : 2, pages = Math.ceil(l.length / per); F.page = Math.min(F.page, pages - 1);
      el.innerHTML = `<div class="book"><div class="spread">${l.slice(F.page * per, F.page * per + per).map((r, i) => `<div class="page p${i}">${entry(r)}<span class="pno">${F.page * per + i + 1}</span></div>`).join('')}</div>
        <div class="turn"><button type="button" class="btn small line dark" data-page="-1" ${F.page ? '' : 'disabled'}>${T('Previous page', '上一页')}</button><span>${F.page + 1} / ${pages}</span><button type="button" class="btn small line dark" data-page="1" ${F.page < pages - 1 ? '' : 'disabled'}>${T('Next page', '下一页')}</button></div></div>`;
    }
  }

  // ---- the entry form
  let cur = null;
  const blank = () => ({ date: today(), rating: 0, feelings: [], genres: [], pace: '', title: '', review: '' });
  function notes(m) {
    if (!m) return '';
    const s = MF.sound(m);
    return `<div class="f-notes"><p>${MF.meta(m)}</p>${s ? s + `<p class="fine">${T('Read from the film’s own notes. Nothing to fill in.', '自动读取电影自身的资料，无需填写。')}</p>` : ''}</div>`;
  }
  function form(r, focus = true) {
    cur = r; const m = film(r.filmId), d = $('#logger'), custom = !m && r.title;
    d.innerHTML = `<form id="log-form" method="dialog" novalidate>
      <header><p class="kicker">${T('Film journal', '观影手账')}</p><h2>${r.id ? T('Edit entry', '编辑记录') : T('New diary entry', '新的观影记录')}</h2><p class="sub">${T('Record a screening, not a survey.', '记录一次观影，而不是填一份问卷。')}</p><button type="button" class="x" data-close>${T('Close', '关闭')}</button></header>
      <fieldset class="f-film"><legend><i>01</i> ${T('The film', '选择电影')}</legend><div id="f-cv">${m ? cover(m) : own({ title: r.title || '?', year: r.year })}</div><div>
        <label for="f-title" class="vh">${T('Film', '电影')}</label><input id="f-title" autocomplete="off" value="${esc(m ? pick(m.title, m.titleZh) : r.title)}" placeholder="${pick('Start typing a title', '输入片名')}"><div id="f-sug"></div><div id="f-notes">${notes(m)}</div>
        <div id="f-own" ${custom ? '' : 'hidden'}><p class="hint">${T('Not on our shelf, so tell us a little about it. It still counts in your report.', '片库里没有这部，请补充一点信息，它一样会计入周刊。')}</p><span class="lab">${T('Genre', '类型')}</span>${group('checkbox', 'f-gen', 'genres', r.genres)}<span class="lab">${T('Pace', '节奏')}</span>${group('radio', 'f-pace', 'pace', [r.pace])}</div></div></fieldset>
      <fieldset class="two"><legend><i>02</i> ${T('Date and rating', '观看日期与评分')}</legend><div><label for="f-date">${T('Date watched', '观看日期')}</label><input id="f-date" type="date" max="${today()}" value="${r.date}"></div>
        <div><span class="lab">${T('Rating', '评分')}</span><div class="reels" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map(i => `<label><input type="radio" name="f-rate" id="f-rate${i}" value="${i}" ${r.rating === i ? 'checked' : ''}><i></i><span class="vh">${i}</span></label>`).join('')}</div></div></fieldset>
      <fieldset><legend><i>03</i> ${T('Mood before watching', '看之前的心情')}</legend>${group('radio', 'f-mood', 'moods', [r.moodBefore], [r.moodBefore])}</fieldset>
      <fieldset><legend><i>04</i> ${T('How you felt afterwards', '看完之后的感受')}</legend>${group('checkbox', 'f-feel', 'feelings', r.feelings)}</fieldset>
      <fieldset><legend><i>05</i> ${T('A few words', '写下一点感想')}</legend><label for="f-rev" class="vh">${T('Your review', '你的影评')}</label><textarea id="f-rev" rows="4" maxlength="1200" placeholder="${pick('Which scene stayed with you?', '哪一幕留在了你的记忆里？')}">${esc(r.review)}</textarea></fieldset>
      <label class="chip fav"><input type="checkbox" id="f-fav" ${r.favorite ? 'checked' : ''}><span>${T('Add to favourites', '加入最爱')}</span></label>
      <p id="f-err" role="alert"></p>
      <div class="row end"><button type="button" class="btn line dark" data-close>${T('Cancel', '取消')}</button><button type="submit" class="btn red">${r.id ? T('Save changes', '保存修改') : T('Add to my diary', '写进日记')}</button></div></form>`;
    if (!d.open) d.showModal(); d.scrollTop = 0; if (focus && !m && !r.title) $('#f-title').focus();
  }
  const val = n => $(`#log-form input[name="${n}"]:checked`)?.value || '', vals = n => $$(`#log-form input[name="${n}"]:checked`).map(i => i.value);
  // Everything not on the form (including an old soundtrack field) is carried over from the record as it was.
  const collect = () => { const m = film(cur.filmId); return { ...cur, title: m ? m.title : cur.tmdb ? cur.title : $('#f-title').value.trim(), titleZh: m ? m.titleZh : cur.titleZh || '', year: m ? m.year : cur.year || null, genres: m ? m.genres : vals('f-gen'), pace: m ? m.pace : val('f-pace'), date: $('#f-date').value, rating: +val('f-rate') || 0, moodBefore: val('f-mood'), feelings: vals('f-feel'), review: $('#f-rev').value.trim(), favorite: $('#f-fav').checked }; };
  const draft = () => { if (!cur?.id) store.write('draft', collect()); };
  const find = q => { q = q.toLowerCase(); return MF.movies.filter(m => [m.title, m.titleZh, m.originalTitle].some(t => t.toLowerCase().includes(q))).slice(0, 6); };
  let ask = 0;
  async function suggest() {
    const q = $('#f-title').value.trim(), el = $('#f-sug'); cur.filmId = null; cur.tmdb = null; cur.titleZh = ''; cur.year = null; $('#f-cv').innerHTML = own({ title: q || '?' }); $('#f-notes').innerHTML = '';
    const l = q ? find(q) : []; $('#f-own').hidden = !q || l.some(m => [m.title, m.titleZh].some(t => t.toLowerCase() === q.toLowerCase()));
    const row = (a, b, c) => `<button type="button" ${a}><strong>${b}</strong> <span>${c}</span></button>`;
    el.innerHTML = l.map(m => row(`data-pick="${m.id}"`, T(esc(m.title), esc(m.titleZh)), `${m.year}, ${esc(m.director)}`)).join('');
    if (q.length > 1 && MF.tmdb?.on) { const n = ++ask, r = await MF.tmdb.search(q); if (n !== ask || !$('#f-sug')) return; MF.diary.found = r; el.insertAdjacentHTML('beforeend', r.map((m, i) => row(`data-tm="${i}"`, esc(m.title), `${m.year || ''} TMDB`)).join('')); }
  }
  const open = (filmId, id) => {
    if (id) return form(structuredClone(store.record(id)));
    const d = store.read('draft', null);
    form(filmId ? { ...blank(), filmId } : d && (d.title || d.review) ? { ...blank(), ...d, date: today() } : blank());
  };
  function bind() {
    const d = $('#logger');
    d.addEventListener('input', e => { if (e.target.id === 'f-title') suggest(); draft(); });
    d.addEventListener('click', e => {
      const p = e.target.closest('[data-pick],[data-tm]');
      if (p) { const keep = collect(); if (p.dataset.pick) form({ ...keep, filmId: p.dataset.pick, tmdb: null }, false); else { const m = MF.diary.found[+p.dataset.tm]; form({ ...keep, filmId: null, tmdb: m.id, title: m.title, titleZh: m.title, year: m.year, genres: m.genres }, false); } draft(); }
    });
    d.addEventListener('submit', e => {
      e.preventDefault(); const r = collect(), m = !r.filmId && !r.tmdb && MF.movies.find(x => [x.title, x.titleZh].some(t => t.toLowerCase() === r.title.toLowerCase()));
      if (m) Object.assign(r, { filmId: m.id, title: m.title, titleZh: m.titleZh, year: m.year, genres: m.genres, pace: m.pace });
      const err = !r.title ? ['Choose a film first.', '请先选择一部电影。', '#f-title'] : !r.date || r.date > today() ? ['Choose a date up to today.', '请选择今天或更早的日期。', '#f-date'] : !r.rating ? ['Give it a rating from one to five reels.', '请打分，一到五个胶片盘。', '#f-rate1'] : null;
      if (err) { $('#f-err').innerHTML = T(err[0], err[1]); $(err[2]).focus(); return; }
      const isNew = !r.id, was = store.sampling && isNew, ok = store.saveRecord(r); if (isNew) store.write('draft', null);
      d.close(); F.sel = null; MF.toast(!ok ? T('Saved for this visit only: this browser is blocking storage.', '浏览器禁止了存储，本次记录只在当前页面有效。') : was ? T('Added. The sample diary is closed and yours has started.', '已添加。示例日记已关闭，你的日记开始了。') : isNew ? T('Added to your diary.', '已写进日记。') : T('Changes saved.', '修改已保存。'));
      if (isNew && location.hash !== '#my-diary') location.hash = 'my-diary';
    });
    $('#entries').addEventListener('click', e => {
      const f = e.target.closest('[data-rec]'), p = e.target.closest('[data-page]');
      if (f && !e.target.closest('[data-film]')) { F.sel = f.dataset.rec; render(); }
      if (p) { F.page += +p.dataset.page; render(); const s = $('.book .spread'); s?.classList.add(+p.dataset.page > 0 ? 'fwd' : 'bwd'); }
    });
    $('#diary-bar').addEventListener('click', e => { const v = e.target.closest('[data-view]'); if (v) { F.view = v.dataset.view; store.write('diaryView', F.view); render(); } });
  }
  const remove = id => { const r = store.record(id), undo = store.deleteRecord(id); MF.toast(T(`Deleted ${esc(r.title)}.`, `已删除《${esc(r.titleZh || r.title)}》。`), undo); };

  // ---- sample diary, always labelled as a sample. Dates are relative to this week.
  MF.sampleRecords = () => {
    const mon = MF.monday(today()), R = [
      [-7, 'perfect-days', 5, 'Exhausted', ['Calm', 'Comforted'], 'He looks up at the trees every single morning. I walked home the long way.', 1], [-6, 'rear-window', 4, 'Excited', ['Uneasy', 'Excited'], 'Closed my curtains afterwards.'], [-5, 'in-the-mood-for-love', 5, 'Lonely', ['Moved', 'Melancholic'], 'The corridor, the noodles, the music again. Almost nothing is said.', 1], [-3, 'past-lives', 5, 'Sad', ['Moved', 'Melancholic'], 'That last walk to the car. No music, just the street.', 1], [-2, 'chungking-express', 4, 'Anxious', ['Excited', 'Moved'], 'Now I want canned pineapple.'], [-1, 'fallen-angels', 4, 'Excited', ['Excited', 'Thoughtful'], 'Neon, a motorbike, and that tunnel.'],
      [-13, 'singin-in-the-rain', 4, 'Happy', ['Excited', 'Inspired'], 'Impossible to sit still.'], [-10, 'knives-out', 3, 'Confused', ['Excited'], 'Guessed half of it.'], [-9, 'moonlight', 5, 'Lonely', ['Moved'], ''], [-17, 'arrival', 4, 'Peaceful', ['Thoughtful', 'Moved'], 'I need to watch the first ten minutes again.']];
    return R.map(([o, id, rating, moodBefore, feelings, review, fav], i) => { const m = film(id); return { id: 'sample' + i, sample: true, filmId: id, title: m.title, titleZh: m.titleZh, year: m.year, genres: m.genres, pace: m.pace, date: MF.addDays(mon, o), rating, moodBefore, feelings, review, favorite: !!fav, createdAt: i, updatedAt: i }; });
  };
  MF.diary = { render, open, bind, remove };
}
