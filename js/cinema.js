// cinema.js: My Cinema, the private archive. Director of the Month (with its theme), Inside the Director's World,
// past months, the film personality poster and taste statistics.
{
  const { $, $$, T, tr, V, esc, store, film, cover, profile, engine, today, addDays, monday, month, pick, director: D } = MF;
  const view = { ym: null, preview: null };
  const rnd = (seed, i) => (engine.hash(seed + i) % 1000) / 1000;

  // ---- theme decoration: original shapes in each director's colours, no film stills
  const A = n => `assets/collage/${n}.webp`, im = (n, k, st = '') => `<img src="${A(n)}" class="${k}" alt="" style="${st}">`;
  function decor(theme, d, films) {
    const p = D.PEOPLE[d] || {}, seed = theme + view.ym;
    if (theme === 'wkw') return `${[...Array(26)].map((_, i) => `<i class="bub" style="--x:${(rnd(seed, i) * 100).toFixed(1)}%;--s:${(4 + rnd(seed, i + 40) * 14).toFixed(0)}px;--d:${(6 + rnd(seed, i + 80) * 10).toFixed(1)}s;--w:${(-rnd(seed, i + 9) * 12).toFixed(1)}s"></i>`).join('')}
      <div class="neonl"></div><div class="school">${[1, 3, 5, 2, 7, 4, 6].map((n, i) => im('fish' + n, `fs s${i}${[2, 4, 6].includes(n) ? ' l' : ''}`)).join('')}${im('fish1', 'fs near')}</div><p class="vname" lang="zh-Hant">${esc(p.native || p.zh || '')}</p>`;
    if (theme === 'wes') return `<div class="hotel"></div>${im('swan1', 'w-sw a')}${im('swan1', 'w-sw b')}`;
    if (theme === 'kurosawa') return `<div class="rain"></div><span class="seal" lang="ja">${esc((p.native || '黒澤明').slice(0, 2))}</span>`;
    if (theme === 'sofia') return `<div class="leak"></div>${im('rose', 's-rose')}${films.slice(0, 3).map((m, i) => `<span class="doodle d${i}">${esc(m.title.toLowerCase())}</span>`).join('')}`;
    if (theme === 'miyazaki') return `<div class="summer"></div><div class="summer two"></div><div class="sea"></div>${['swan3', 'swan2', 'swan1', 'swan4', 'swan2'].map((n, i) => im(n, 'fly f' + i)).join('')}`;
    if (theme === 'hitchcock') return `<div class="stairs"></div>${im('shadowhand', 'sh-hand')}`;
    return `${im('fan', 'h-fan')}<div class="sprockets"></div>`;
  }

  // ---- Director of the Month
  function current() {
    const all = D.archive(), now = month(today());
    if (!view.ym) view.ym = now;
    const e = all.find(x => x.ym === view.ym) || { ym: view.ym, directors: [], pick: D.picks()[view.ym] || null };
    return { all, e, now };
  }
  function dotm() {
    const { all, e, now } = current(), c = D.calc(view.ym), lab = D.label(view.ym);
    let mode = 'empty', names = [];
    if (view.preview) { mode = 'preview'; names = [D.THEMES[view.preview].director]; }
    else if (e.pick) { mode = 'pick'; names = [e.pick]; }
    else if (e.directors?.length) { mode = e.directors.length > 1 ? 'tie' : 'auto'; names = e.directors; }
    const d = names[0], theme = view.preview || (d ? D.themeOf(d) : 'none'), T0 = D.THEMES[theme];
    $('#p-my-cinema').dataset.theme = theme;
    const stat = c.ranked.find(x => x.director === d), watched = stat ? stat.films.map(film) : [], films = (watched.length ? watched : D.works(d || '')).slice(0, 5);
    const lead = c.ranked.find(x => x.n === 1);
    if (mode === 'empty') return `<section class="dotm empty" aria-labelledby="dotm-h"><div class="dotm-art" aria-hidden="true">${im('fan', 'h-fan')}${im('loge', 'h-loge')}</div>
      <p class="kicker">MOODFLIX · ${T('Auteur archive', '作者档案')} · ${T(lab.en, lab.zh)}</p><h1 id="dotm-h">${T('Director of the Month', '本月最爱导演')}</h1>
      <p class="wait">${T('Your director of the month is still waiting to be discovered.', '你的本月最爱导演，还在等待被发现。')}</p>
      <p>${c.logged ? (lead ? T(`You have logged one film by ${esc(lead.director)} this month. One more by the same director and this room changes to match their films.`, `这个月你记录了一部${esc(D.zhName(lead.director))}的电影。再看一部同一导演的作品，这个展厅就会换成他的风格。`) : T(`You have logged ${c.logged} films this month, each by a different director.`, `这个月你记录了 ${c.logged} 部电影，导演各不相同。`)) : T('Log two films by the same director this month and this room takes on their style.', '这个月记录两部同一导演的电影，这个展厅就会换上他的风格。')}</p>
      <div class="row"><button class="btn red" data-log="">${T('Log a film', '记一部电影')}</button>${store.records().length ? '' : `<button class="btn line" data-sample="on">${T('See it with a sample diary', '用示例日记看看')}</button>`}</div>
      <div class="previews"><p>${T('Or walk through one of the exhibitions:', '或者先逛逛其中一个展厅：')}</p>${previewButtons()}</div></section>`;
    const tie = mode === 'tie' ? names.slice(1).map(x => `<span class="tie">${T(`Tied with ${esc(x)}`, `与${esc(D.zhName(x))}并列`)}</span>`).join('') : '';
    const badge = { auto: T('Calculated from your diary', '根据你的日记计算'), tie: T('Calculated from your diary', '根据你的日记计算'), pick: T('Your own pick, not a calculation', '你自己选的，不是计算结果'), preview: T('Preview of the exhibition, not your result', '展厅预览，不是你的结果') }[mode];
    const avg = stat ? stat.avg.toFixed(1) : '–';
    const th = profile.count(watched.map(m => ({ m })), r => r.m.themes).slice(0, 2).map(x => x[0]);
    const note = mode !== 'preview' && stat?.n >= 2 && th.length ? T(`This month, you kept returning to stories of ${th.join(' and ')}.`, `这个月，你一再回到关于${th.map(x => V.themes[x] || x).join('与')}的故事。`) : mode === 'pick' && !stat ? T('You have not logged a film by this director this month yet.', '这个月还没有记录这位导演的电影。') : '';
    const P = D.PEOPLE[d] || {};
    return `<section class="dotm" aria-labelledby="dotm-h" data-mode="${mode}">
      <div class="dotm-art" aria-hidden="true">${decor(theme, d, films)}</div>
      <div class="dotm-head">
        <p class="kicker">MOODFLIX · ${T('Auteur archive', '作者档案')} · ${T(lab.en, lab.zh)}</p>
        <h1 id="dotm-h">${T('Director of the Month', '本月最爱导演')}</h1>
        <h2 class="dname"><span class="en-n">${esc(d)}</span><span class="zh-n">${esc(P.zh || '')}${P.native && P.native !== P.zh ? ` · ${esc(P.native)}` : ''}</span></h2>
        ${T0.name ? `<p class="tname">${T(T0.name[0], T0.name[1])}</p>` : ''}<p class="badge">${badge}</p>${tie}
      </div>
      <div class="dotm-posters" style="--n:${Math.max(1, films.length)}">${films.map((m, i) => `<button class="film f${i}" data-film="${m.id}" type="button">${cover(m)}<span class="chap">${T('Chapter', '第')} ${['I', 'II', 'III', 'IV', 'V'][i]}${pick('', ' 章')}</span></button>`).join('')}</div>
      <div class="dotm-facts">
        ${mode === 'preview' ? `<p>${T('This is how the room looks when this director is your director of the month. The films shown are from our shelf.', '这是当这位导演成为你的本月最爱时，展厅的样子。展示的是片库里的作品。')}</p><button class="btn line" id="end-preview" type="button">${T('Back to my archive', '回到我的档案')}</button>`
        : `<dl><div><dt>${T('Films watched', '本月观看')}</dt><dd>${String(stat?.n || 0).padStart(2, '0')}</dd></div><div><dt>${T('Saved', '收藏')}</dt><dd>${String(stat?.saved || 0).padStart(2, '0')}</dd></div><div><dt>${T('Average rating', '平均评分')}</dt><dd>${avg}</dd></div></dl>
        ${note ? `<p class="note">${note}</p>` : ''}${stat?.last ? `<p class="last">${T('Last watched', '最近一次')}: <strong>${T(esc(stat.last.title), esc(stat.last.titleZh || stat.last.title))}</strong>, ${MF.fmt(stat.last.date, { month: 'short', day: 'numeric' })}</p>` : ''}`}
      </div>
      ${theme === 'wkw' && stat?.last ? `<p class="subtitle">${T(`${MF.day(stat.last.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}. The last time you watched ${esc(stat.last.title)}.`, `${MF.day(stat.last.date).getMonth() + 1} 月 ${MF.day(stat.last.date).getDate()} 日，你最后一次看《${esc(stat.last.titleZh || stat.last.title)}》。`)}</p>` : ''}
    </section>${world(d, theme, watched)}`;
  }
  const previewButtons = () => Object.keys(D.THEMES).filter(k => k !== 'house').map(k => `<button type="button" class="pv" data-preview="${k}" style="--a:${D.THEMES[k].palette[0][0]};--b:${D.THEMES[k].palette[2][0]}">${T(D.THEMES[k].director, D.zhName(D.THEMES[k].director))}<small>${T(...D.THEMES[k].name)}</small></button>`).join('');

  // ---- Inside the Director's World
  function world(d, theme, watched) {
    const t = D.THEMES[theme], all = D.works(d), seenIds = new Set(store.records().map(r => r.filmId)), next = D.nextScreening(d);
    if (!t) return '';
    return `<section class="world" aria-labelledby="world-h"><h2 id="world-h">${T("Inside the director's world", '导演的电影世界')}</h2>
      <div class="w-grid">
        ${t.sig ? `<article class="w-sig"><h3>01 · ${T("Director's signature", '导演的视觉特征')}</h3><p>${T(...t.sig)}</p></article>` : ''}
        <article class="w-pal"><h3>02 · ${T('Colour palette', '代表性色彩')}</h3><ul>${t.palette.map(([h, en, zh]) => `<li><i style="background:${h}"></i><span>${T(en, zh)}</span><code>${h}</code></li>`).join('')}</ul></article>
        ${t.lang ? `<article class="w-lang"><h3>03 · ${T('Cinematic language', '电影语言')}</h3><dl>${t.lang.map(([a, b, en, zh]) => `<div><dt>${T(a, b)}</dt><dd>${T(en, zh)}</dd></div>`).join('')}</dl></article>` : ''}
        <article class="w-films"><h3>04 · ${T('Filmography on our shelf', '片库里的作品')}</h3><ol>${all.map(m => `<li class="${seenIds.has(m.id) ? 'seen' : ''}"><button class="film" data-film="${m.id}" type="button">${cover(m)}</button><span>${m.year}</span><strong>${T(esc(m.title), esc(m.titleZh))}</strong><em>${seenIds.has(m.id) ? T('In your diary', '已在日记里') : T('Not seen yet', '还没看过')}</em></li>`).join('')}</ol></article>
        <article class="w-next"><h3>05 · ${T('Next screening', '下一场放映')}</h3>${next ? `<button class="film" data-film="${next.id}" type="button">${cover(next)}</button><div><p class="ti">${MF.titles(next)}</p><p class="meta">${MF.meta(next)}</p><p>${T(esc(next.synopsis), esc(next.synopsisZh))}</p><div class="row">${MF.saveBtn(next.id)}<button class="btn small line" data-log="${next.id}">${T('I watched it', '我看过了')}</button></div></div>` : `<p>${T('You have seen every film of theirs on our shelf.', '片库里这位导演的作品你都看过了。')}</p>`}</article>
      </div></section>`;
  }

  // ---- past months and the manual pick
  function months() {
    const { all, now } = current(), dirs = [...new Set(MF.movies.map(m => m.director))].sort(), cur = all.find(x => x.ym === view.ym);
    const chips = (all.length ? all : [{ ym: now, directors: [] }]).map(x => { const d = x.pick || x.directors?.[0], th = d ? D.THEMES[D.themeOf(d)] : null, l = D.label(x.ym); return `<button type="button" class="mo ${x.ym === view.ym && !view.preview ? 'on' : ''}" data-month="${x.ym}" style="--a:${th?.palette[0][0] || 'transparent'};--b:${th?.palette[2]?.[0] || th?.palette[1][0] || 'currentColor'}"><span>${T(l.en, l.zh)}</span><strong>${d ? T(esc(d), esc(D.zhName(d))) : T('No director yet', '暂无')}</strong>${x.pick ? `<em>${T('your pick', '自选')}</em>` : ''}</button>`; }).join('');
    return `<section class="months" aria-labelledby="mo-h"><h2 id="mo-h">${T('Your months in film', '你的每月电影')}</h2><p class="sub">${T('Each month keeps its own director and its own room. Past months stay as they were.', '每个月都保留自己的导演和展厅风格，过去的月份不会被覆盖。')}</p>
      <div class="mo-row">${chips}</div>
      <div class="mo-pick"><label for="pick-d">${T(`Choose your own director for ${D.label(view.ym).en}`, `为 ${D.label(view.ym).zh} 手动指定导演`)}</label><select id="pick-d"><option value="">${pick('Use the calculation', '使用计算结果')}</option>${dirs.map(x => `<option value="${esc(x)}" ${cur?.pick === x ? 'selected' : ''}>${esc(pick(x, D.zhName(x)))}</option>`).join('')}</select><p class="fine">${T('A pick is labelled as yours, and kept apart from the calculated result.', '手动指定会标注为"你自己选的"，与计算结果分开保存。')}</p></div>
      <div class="previews"><p>${T('Preview an exhibition', '预览展厅')}</p>${previewButtons()}</div></section>`;
  }

  // ---- personality poster (canvas): colours per type, the posters of the films that shaped it
  const imgs = {}, load = src => (imgs[src] ??= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
  // ground, figure, its width and centre, then small pieces [name, x, y, width, turn]
  const SET = {
    observer: ['neon', 'loge', 860, 640, 640, [['swan4', 200, 180, 260, -.1]]],
    sunshine: ['summer', 'bar', 1500, 760, 640, [['swan3', 230, 200, 380, 0]]],
    dream: ['summer', 'gold', 900, 540, 520, [['rose', 840, 800, 460, -.2], ['swan3', 270, 190, 420, 0], ['ship', 860, 180, 190, .1]]],
    detective: ['stairs', 'figaro', 900, 600, 610, [['butterfly', 190, 220, 200, -.3]]],
    heart: ['morris', 'vermeer', 940, 580, 600, [['rose', 190, 640, 430, .2]]],
    escaper: ['summer', 'ship', 620, 620, 560, [['swan3', 250, 230, 420, 0], ['gold', 800, 860, 420, .1]]]
  };
  async function poster(cv, p, facts, top) {
    const A0 = p.top.art, W = 1080, H = 1500, c = cv.getContext('2d'); cv.width = W; cv.height = H;
    await Promise.all(['900 120px "Playfair Display"', '400 60px "Anton"', '400 40px "Special Elite"'].map(f => document.fonts.load(f))).catch(() => {});
    const [bg, fig, w, x, y, extra] = SET[p.top.id] || SET.dream, [G, Fan, Fig, ...X] = await Promise.all([bg, 'fan', fig, ...extra.map(e => e[0])].map(n => load(A(n)))), P = (await Promise.all(top.slice(0, 3).map(m => load(m.poster)))).filter(Boolean);
    c.fillStyle = A0.bg; c.fillRect(0, 0, W, H);
    if (G) { const k = Math.max(W / G.width, 1100 / G.height); c.drawImage(G, (W - G.width * k) / 2, 0, G.width * k, G.height * k); }
    const put = (i, x, y, w, r = 0) => { if (!i) return; const h = w * i.height / i.width; c.save(); c.translate(x, y); c.rotate(r); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 16; c.drawImage(i, -w / 2, -h / 2, w, h); c.restore(); };
    put(Fan, x, y - 120, 1250, .2); put(Fig, x, y, w);
    X.forEach((i, n) => put(i, ...extra[n].slice(1)));
    P.forEach((im, i) => { const w = 176, h = w * im.height / im.width; c.save(); c.translate(150 + i * 205, 905 + (i % 2) * 22); c.rotate([-.08, .05, -.03][i]); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 18; c.shadowOffsetY = 8; c.fillStyle = '#fdf9ef'; c.fillRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + 18); c.shadowColor = 'transparent'; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); });
    c.fillStyle = '#111'; c.fillRect(0, 1060, W, 440);
    c.fillStyle = '#F0E8D9'; c.font = '400 34px "Special Elite", monospace'; c.fillText('MOODFLIX · FILM PERSONALITY', 64, 1124);
    const name = p.top.name.replace('The ', '').toUpperCase(); let s = 150; c.font = `900 ${s}px "Playfair Display", serif`; while (c.measureText(name).width > 950) c.font = `900 ${s -= 4}px "Playfair Display", serif`;
    c.fillStyle = A0.hot === '#111' ? '#F0E8D9' : A0.hot; c.fillText(name, 60, 1124 + s * .95); c.fillStyle = '#F0E8D9'; c.font = '400 38px "Special Elite", "PingFang SC", monospace'; c.fillText(facts, 64, 1440, 720); c.textAlign = 'right'; c.font = '400 52px "Anton"'; c.fillText(p.top.zh, 1020, 1446); c.textAlign = 'left';
  }

  const rows = (g, list, max = 5) => { const top = list[0]?.[1] || 1; return `<div class="hb">${list.slice(0, max).map(([k, n]) => `<div><span>${tr(g, k)}</span><i><b style="width:${100 * n / top}%"></b></i><em>${n}</em></div>`).join('')}</div>`; };
  function persona() {
    const R = store.records(), p = profile.personality(), long = R.length >= 3;
    if (!p) return `<section class="persona none"><h2>${T('Film personality', '电影人格')}</h2><p class="big">${T('Not printed yet. Log or save a film, or visit the box office, and a first reading appears here. These are the six it could be.', '还没有冲印。记录或收藏一部电影，或者去售票厅问一问，这里就会出现第一版。它会是下面六种之一。')}</p><div class="types">${profile.TYPES.map(t => `<div style="--b:${t.art.bg};--f:${t.art.fg};--h:${t.art.hot}"><span class="ty-p" aria-hidden="true" style="background-image:url(${A(SET[t.id][0])})"><img src="${A(SET[t.id][1])}" alt="" loading="lazy" class="${t.id}"></span><strong>${T(t.name, t.zh)}</strong><p>${T(...t.line)}</p></div>`).join('')}</div></section>`;
    const facts = R.length ? pick(`${R.length} ${R.length === 1 ? 'film' : 'films'} logged`, `已记录 ${R.length} 部电影`) : pick('From your saved films and answers', '来自收藏和问答');
    const top = [...R].filter(r => film(r.filmId)).sort((a, b) => b.rating - a.rating).map(r => film(r.filmId)).concat(store.saved().map(film).filter(Boolean)).filter((m, i, l) => l.indexOf(m) === i);
    setTimeout(() => { const cv = $('#poster'); if (cv) poster(cv, p, facts, top); });
    return `<section class="persona"><canvas id="poster" role="img" aria-label="${esc(p.top.name)}. ${esc(facts)}"></canvas><div id="who">
      <p class="kicker">${long ? T('Your film personality', '你的电影人格') : T('An early tendency, not yet a personality', '初步倾向，还不是长期人格')}</p>
      <h2>${T(p.top.name, p.top.zh)}</h2><p class="big">${T(...p.top.line)}</p><p>${T(...p.top.sign)}</p>
      <p class="base">${long ? T(`Based on ${R.length} logged films, your saved films and your last answers at the box office. Higher ratings count more.`, `依据 ${R.length} 条观影记录、收藏和最近一次问答，评分越高权重越大。`) : T(`Based on ${R.length ? `${R.length} logged ${R.length === 1 ? 'film' : 'films'}, ` : ''}your saved films and your last box-office answers. Log ${3 - R.length} more ${3 - R.length === 1 ? 'film' : 'films'} for a long-term reading.`, `依据${R.length ? ` ${R.length} 条观影记录、` : ''}收藏和最近一次问答。再记录 ${3 - R.length} 部，就会得到长期的电影人格。`)} ${T('It describes film taste, not your psychology.', '它描述的是观影口味，不是心理测试。')}</p>
      <div class="mix">${p.ranked.map(x => `<div><span>${T(x.type.name.replace('The ', ''), x.type.zh)}</span><i><b style="width:${100 * x.share / p.ranked[0].share}%"></b></i><em>${x.share}%</em></div>`).join('')}</div>
      ${MF.canSave ? `<div class="row"><button class="btn line" id="save-poster" type="button">${T('Save poster as PNG', '保存海报 PNG')}</button></div>` : ''}</div></section>`;
  }
  function taste() {
    const R = store.records(); if (!R.length) return '';
    const pool = R.map(r => ({ ...r, m: film(r.filmId) })), C = get => profile.count(pool, get);
    const weeks = [...Array(12)].map((_, i) => addDays(monday(today()), -7 * (11 - i))), per = weeks.map(w => R.filter(r => monday(r.date) === w).length), mx = Math.max(3, ...per);
    const pace = C(r => r.pace), sty = C(r => r.m?.soundtrack?.style), avg = (R.reduce((s, r) => s + r.rating, 0) / R.length).toFixed(1);
    return `<section class="taste"><h2>${T('Your archive in numbers', '档案里的数字')}</h2><div class="t-grid">
      <div class="t-big"><b>${R.length}</b><span>${T('films logged', '部已记录')}</span></div><div class="t-big"><b>${avg}</b><span>${T('average rating', '平均评分')}</span></div><div class="t-big"><b>${store.saved().length}</b><span>${T('films saved', '部收藏')}</span></div>
      <section><h3>${T('Favourite genres', '最常看的类型')}</h3>${rows('genres', C(r => r.genres), 6)}</section>
      <section><h3>${T('Preferred pace', '偏好的节奏')}</h3>${rows('pace', pace)}</section>
      <section><h3>${T('Atmosphere', '氛围')}</h3>${rows('atmosphere', C(r => r.m?.atmosphere))}</section>
      ${sty.length ? `<section><h3>${T("The films' soundtracks", '所看电影的配乐')}</h3>${rows('styles', sty)}<p class="fine">${T('From each film’s own notes, not your listening.', '来自电影自身的配乐资料，不是你的听歌记录。')}</p></section>` : ''}
      <section class="t-freq"><h3>${T('Films per week, last 12 weeks', '近 12 周每周观影')}</h3><div class="freq">${per.map((n, i) => `<div title="${weeks[i]}"><em>${n || ''}</em><i style="height:${100 * n / mx}%"></i></div>`).join('')}</div></section>
      <section class="t-recent"><h3>${T('Recently watched', '最近的观影')}</h3><ol>${R.slice(0, 5).map(r => `<li><span>${MF.fmt(r.date, { month: 'short', day: 'numeric' })}</span> ${T(esc(r.title), esc(r.titleZh || r.title))} ${MF.reels(r.rating)}</li>`).join('')}</ol></section>
    </div></section>`;
  }
  function reels() {
    const S = store.saved().map(film).filter(Boolean), F = [...new Set(store.records().filter(r => r.favorite && film(r.filmId)).map(r => film(r.filmId)))];
    const strip = (l, none) => l.length ? `<div class="film-strip" tabindex="0">${l.map(m => `<button class="film" data-film="${m.id}" type="button">${cover(m)}</button>`).join('')}</div>` : `<p class="none">${none}</p>`;
    return `<section class="reel-sec"><h2>${T('Saved reel', '收藏')}</h2>${strip(S, T('Nothing saved yet. Use Save film on any title.', '还没有收藏。在任意电影上点"收藏"即可。'))}<h2>${T('Favourites', '最爱')}</h2>${strip(F, T('No favourites yet. Tick Add to favourites in a diary entry.', '还没有最爱。写日记时勾选"加入最爱"。'))}</section>`;
  }

  function render() {
    const el = $('#cin-root'); $('#sample-note-c').hidden = !store.sampling;
    el.innerHTML = dotm() + months() + persona() + taste() + reels();
    const pg = $('#p-my-cinema'); if (pg.dataset.shown !== pg.dataset.theme) { pg.dataset.shown = pg.dataset.theme; pg.classList.remove('enter'); void pg.offsetWidth; pg.classList.add('enter'); }
    const cs = getComputedStyle($('#p-my-cinema')); for (const k of ['bg', 'fg', 'acc']) document.body.style.setProperty('--t-' + k, cs.getPropertyValue('--t-' + k));
    $('#pick-d').onchange = e => { D.setPick(view.ym, e.target.value); view.preview = null; render(); };
    const sp = $('#save-poster'); if (sp) sp.onclick = () => $('#poster').toBlob(b => MF.saveFile('moodflix-personality.png', b));
    const ep = $('#end-preview'); if (ep) ep.onclick = () => { view.preview = null; render(); scrollTo({ top: 0 }); };
  }
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-preview]'), mo = e.target.closest('[data-month]');
    if (p) { view.preview = p.dataset.preview; render(); scrollTo({ top: 0, behavior: 'smooth' }); }
    if (mo) { view.ym = mo.dataset.month; view.preview = null; render(); scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  MF.cinema = { render, view };
}
