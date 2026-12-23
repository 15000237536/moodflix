// assistant.js: the Box Office. Seven questions, one at a time, answered by tapping or in your own words.
// The attendant follows written rules and keywords. It is not an AI chatbot.
{
  const { $, $$, T, tr, V, esc, store, engine, cover, film, pick } = MF;
  const keys = g => Object.keys(V[g]);
  const STEPS = [
    { key: 'mood', many: false, opts: keys('moods'), g: 'moods', q: ['Good evening. How are you feeling tonight?', '晚上好。今晚感觉怎么样？'], stub: ['Feeling', '心情'] },
    { key: 'need', many: false, opts: keys('needs'), g: 'needs', q: ['And what do you need from tonight’s film?', '那么，今晚你需要一部怎样的电影？'], stub: ['Needs', '需要'] },
    { key: 'genres', many: true, opts: keys('genres'), g: 'genres', q: ['What kind of story? Pick as many as you like, or none.', '想看什么样的故事？可以多选，也可以都不选。'], stub: ['Story', '类型'], none: ['Anything', '都可以'] },
    { key: 'pace', many: false, opts: keys('paces'), g: 'paces', q: ['How should it unfold?', '你希望它怎样展开？'], stub: ['Pace', '节奏'] },
    { key: 'time', many: false, opts: keys('times'), g: 'times', q: ['How much time do we have?', '我们有多少时间？'], stub: ['Time', '时长'] },
    { key: 'cinema', many: true, opts: keys('cinema'), g: 'cinema', q: ['What kind of cinema do you love?', '你偏爱哪一类电影？'], stub: ['Cinema', '偏好'], none: ['No preference', '没有偏好'] },
    { key: 'avoid', many: true, opts: keys('avoid'), g: 'avoid', q: ['Last one. Anything you would rather not see tonight?', '最后一个问题：今晚有什么不想看到的吗？'], stub: ['Avoid', '避开'], none: ['Nothing', '没有'] },
  ];
  const lab = (g, k) => g === 'times' ? T(...V.times[k]) : tr(g, k);
  const label = (s, v) => s.many ? (v?.length ? v.map(k => lab(s.g, k)).join(', ') : T(...s.none)) : lab(s.g, v);

  // What the attendant says back. Every line depends on the answer given.
  const REPLY = {
    mood: { Happy: ['Good. Let’s keep it that way.', '很好，那我们把这份好心情留住。'], Sad: ['I’m sorry tonight feels heavy. We’ll go gently.', '今晚有点沉，那我们慢慢来。'], Lonely: ['Then let’s find you good company for a couple of hours.', '那就给你找一位能陪你两个小时的好伙伴。'], Exhausted: ['Long day. We’ll find something that asks very little of you.', '辛苦了。我们找一部不太费力气的电影。'], Anxious: ['Let’s find somewhere calmer to be for a while.', '那我们找个能让你安静下来的地方待一会儿。'], Confused: ['That’s alright. Sometimes a film sorts things out for us.', '没关系，有时候一部电影会帮我们理清一些事。'], Peaceful: ['A calm night is a good night for a real film.', '平静的夜晚，正适合认真看一部电影。'], Excited: ['Then let’s not waste that energy.', '那可别浪费了这份精力。'] },
    need: { comfort: ['Something warm, then.', '那就来点温暖的。'], resonance: ['A film that understands. I know a few.', '一部懂你的电影，我知道几部。'], escape: ['Somewhere far from here. Noted.', '离这里远一点的地方，记下了。'], release: ['Sometimes it helps to let it out. Tissues are by the door.', '有时候把情绪放出来会好一些，纸巾在门边。'], think: ['Something to chew on. Good.', '来点可以琢磨的，好。'], thrill: ['A racing pulse, then.', '那就来点心跳。'], inspire: ['Something that lifts you up.', '来一部能让你振作起来的。'] },
    pace: { Slow: ['Slow it is. No rush tonight.', '那就慢一点，今晚不赶时间。'], Gentle: ['Gentle. Nothing that shouts.', '温柔一点，不要大喊大叫的。'], Gradual: ['One that takes its time, then pays off.', '慢慢铺垫，最后有回报的那种。'], Fast: ['Tight and quick. Got it.', '紧凑利落，明白。'], Cerebral: ['Something to work out. I like that.', '需要动脑的，我喜欢。'] },
    time: { u90: ['Short and sweet.', '短小精悍。'], m120: ['About two hours. Plenty of choice.', '两个小时左右，选择很多。'], m150: ['Room for a proper story.', '足够讲一个完整的故事。'], o150: ['The whole evening. Let’s go big.', '一整个晚上，那就来部大的。'] },
  };
  const reply = (s, v) => {
    if (REPLY[s.key]?.[v]) return REPLY[s.key][v];
    if (s.key === 'genres') return v.length ? [`${v.map(k => k.toLowerCase()).join(', ')}. Good choices.`, `${v.map(k => V.genres[k]).join('、')}，好选择。`] : ['Open to anything. That makes my job more fun.', '什么都可以，那我挑起来更有意思。'];
    if (s.key === 'cinema') return v.length ? ['I’ll look on those shelves first.', '我先去那几排架子上找。'] : ['Every shelf, then.', '那就每一排都看看。'];
    if (s.key === 'avoid') return v.length ? ['Understood. Those stay out completely.', '明白，这些会被完全排除。'] : ['Nothing off the table.', '没有禁区。'];
    return ['Noted.', '记下了。'];
  };

  let S = { v: 2, a: {}, at: 0, said: [], last: null, results: null, round: 0, shown: [], printed: false };
  try { const o = JSON.parse(sessionStorage.getItem('moodflix.box') || 'null'); if (o?.v === 2) S = { ...S, ...o }; } catch {}
  const keep = () => { try { sessionStorage.setItem('moodflix.box', JSON.stringify({ ...S, results: S.results && { ...S.results, picks: S.results.picks.map(p => ({ ...p, film: { id: p.film.id } })) } })); } catch {} };
  const done = () => STEPS.every(s => s.key in S.a);
  const nextOpen = from => { for (let i = from; i < STEPS.length; i++) if (!(STEPS[i].key in S.a)) return i; return STEPS.length; };

  let typing = 0;
  function type(el, text) { const n = ++typing, still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (still) { el.textContent = text; return; } el.textContent = ''; let i = 0; const go = () => { if (n !== typing) return; el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(go, 18); }; go(); }

  function render() {
    const fin = S.at >= STEPS.length, s = STEPS[Math.min(S.at, STEPS.length - 1)], n = STEPS.filter(x => x.key in S.a).length;
    $('#prog').innerHTML = fin ? T('Your ticket is ready', '你的票已经出好了') : T(`Question ${S.at + 1} of 7`, `第 ${S.at + 1} 题，共 7 题`);
    $('#prog-bar').style.width = (100 * n / 7) + '%';
    $('#rail').innerHTML = STEPS.map((x, i) => `<button type="button" class="stub ${x.key in S.a ? 'torn' : ''} ${i === S.at ? 'now' : ''} ${i === S.fresh ? 'fresh' : ''}" data-step="${i}" ${x.key in S.a || i === S.at ? '' : 'disabled'}><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="k">${T(...x.stub)}</span><span class="v">${x.key in S.a ? label(x, S.a[x.key]) : '—'}</span></button>`).join('');
    $('#said').innerHTML = S.last ? `<p class="reply">${T(esc(S.last[0]), esc(S.last[1]))}</p>` : '';
    const q = $('#ask'); q.dataset.en = fin ? 'Here is your ticket. Three films, each for a different reason.' : s.q[0]; q.dataset.zh = fin ? '这是你的票。三部电影，各有各的理由。' : s.q[1];
    type(q, pick(q.dataset.en, q.dataset.zh));
    const cur = S.a[s.key];
    $('#opts').innerHTML = fin ? `<div class="row"><button class="btn gold" id="again" type="button">${T('Show me three others', '换三部')}</button><button class="btn line" id="restart" type="button">${T('Start over', '重新开始')}</button></div>`
      : `<div class="punches ${s.many ? 'many' : ''}" role="${s.many ? 'group' : 'radiogroup'}" aria-label="${esc(s.q[0])}">${s.opts.map(k => `<button type="button" class="punch ${s.many ? (cur || []).includes(k) : cur === k ? 'on' : ''}" data-v="${k}" aria-pressed="${s.many ? (cur || []).includes(k) : cur === k}">${lab(s.g, k)}</button>`).join('')}</div>
        ${s.many ? `<div class="row"><button class="btn gold" id="multi-ok" type="button">${T('Continue', '继续')}</button><button class="btn line" id="multi-none" type="button">${T(...s.none)}</button></div>` : ''}`;
    if (s.many && !fin) $$('#opts .punch').forEach(b => b.classList.toggle('on', (cur || []).includes(b.dataset.v)));
    $('#back').hidden = S.at === 0; $('#fwd').hidden = fin || !(s.key in S.a);
    $('#free').hidden = fin;
    ticket(); results(); S.fresh = null;
  }
  function answer(i, v) {
    const s = STEPS[i]; S.a[s.key] = v; S.last = reply(s, v); S.fresh = i;
    if (s.key === 'mood' && v === 'Exhausted' && S.a.notBoring) S.last = ['Understood. Tonight we find something that doesn’t take much energy, but still has a story worth following.', '明白了。今晚我们找一部不需要太多精力，却依然有故事、有意思的电影。'];
    S.at = nextOpen(i + 1); if (S.at >= STEPS.length && !done()) S.at = nextOpen(0);
    if (done() && S.at >= STEPS.length) finish(); else S.results = null;
    keep(); render(); $('#opts .punch, #opts .btn')?.focus({ preventScroll: true });
  }
  function finish(again) {
    store.setAnswers(S.a);
    if (again) { S.round++; S.shown = [...S.shown, ...(S.results?.picks || []).map(p => p.film.id)]; } else { S.round = 0; S.shown = []; }
    S.results = engine.recommend(S.a, { exclude: S.shown, round: S.round }); S.printed = false; MF.home.render();
  }

  function ticket() {
    const el = $('#ticket'), fin = S.at >= STEPS.length && S.results?.picks.length;
    el.hidden = !fin; if (!fin) return;
    const f = film(S.results.picks[0].film.id), h = engine.hash(JSON.stringify(S.a) + S.round), seat = `${'DEFGHJK'[h % 7]}${(h >>> 4) % 18 + 1}`;
    el.innerHTML = `<div class="tk-l"><p class="adm">ADMIT ONE</p><p class="cin">MOODFLIX ${T('Cinema', '影院')}</p><p class="ttl">${T(esc(f.title), esc(f.titleZh))}</p>
      <ul>${['mood', 'need', 'time'].map(k => { const s = STEPS.find(x => x.key === k); return `<li><span>${T(...s.stub)}</span> ${label(s, S.a[k])}</li>`; }).join('')}</ul></div>
      <div class="tk-r"><p>${T('Screen', '影厅')} <b>${(h >>> 8) % 7 + 1}</b></p><p>${T('Seat', '座位')} <b>${seat}</b></p><p>${MF.fmt(MF.today(), { month: 'short', day: 'numeric' })}</p><p class="no">Nº ${String(h % 100000).padStart(5, '0')}</p></div>`;
    if (!S.printed) { el.classList.remove('print'); void el.offsetWidth; el.classList.add('print'); S.printed = true; keep(); }
  }

  const ROLECUT = { first: 'I', second: 'II', wild: 'III' };
  function results() {
    const el = $('#results'), R = S.results; el.hidden = !(R || S.similar);
    if (S.similar) {
      const m = film(S.similar);
      el.innerHTML = `<div class="wrap"><h2>${T(`If you like ${esc(m.title)}`, `如果你喜欢《${esc(m.titleZh)}》`)}</h2><p class="lead">${T('Six neighbours on the shelf, matched by theme, mood, genre and atmosphere.', '按主题、情绪、类型和氛围找到的六部相近电影。')}</p>
        <div class="grid six">${engine.similar(m.id).map(x => MF.filmButton(x.film).replace('</span></span></button>', `</span><span class="why">${x.shared.slice(0, 2).map(([g, k]) => tr(g, k)).join(', ')}</span></span></button>`)).join('')}</div><div class="row"><button class="btn line" id="close-sim" type="button">${T('Back to the box office', '回到售票厅')}</button></div></div>`;
      return;
    }
    if (!R) return;
    el.innerHTML = `<div class="wrap"><h2>${T('Now showing, for you', '为你放映')}</h2>${R.picks.length < 3 ? `<p class="lead">${T(`Only ${R.allowed} of our ${R.total} films pass everything you asked to avoid, so here ${R.picks.length === 1 ? 'is one' : `are ${R.picks.length}`}.`, `片库 ${R.total} 部里只有 ${R.allowed} 部完全符合你的排除条件，所以这里只有 ${R.picks.length} 部。`)}</p>` : ''}
      <div class="tickets">${R.picks.map(r => { const m = film(r.film.id), ro = engine.ROLE[r.role]; return `<article class="tk ${r.role}">
        <p class="role"><span>${ROLECUT[r.role]}</span>${T(ro[0], ro[1])}</p>
        <button class="film" data-film="${m.id}" type="button">${cover(m)}</button>
        <div class="tk-main"><h3>${MF.titles(m)}</h3><p class="meta">${MF.meta(m)}</p><p class="tags">${m.genres.map(g => `<span>${tr('genres', g)}</span>`).join('')}</p>
          <p class="syn">${T(esc(m.synopsis), esc(m.synopsisZh))}</p>
          <p class="why"><strong>${T('Why this one', '为什么是它')}</strong> ${T(esc(r.why.en), esc(r.why.zh))}</p>
          <p class="match">${T(`Tag match ${r.score}/100`, `标签匹配 ${r.score}/100`)}</p>
          <div class="row">${MF.saveBtn(m.id, 'btn small gold')}<button class="btn small line" data-film="${m.id}" type="button">${T('Full details', '完整详情')}</button><button class="btn small line" data-log="${m.id}" type="button">${T('I watched it', '我看过了')}</button></div></div></article>`; }).join('')}</div>
      <p class="fine">${T('The match number counts how many of our editorial tags fit your answers. It is not a scientific measure of anything.', '匹配分数只表示有多少编辑标签符合你的回答，不是任何科学测量。')}</p></div>`;
  }

  function reset() { S = { v: 2, a: {}, at: 0, said: [], last: null, results: null, round: 0, shown: [], printed: false }; keep(); render(); }
  function bind() {
    $('#opts').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const s = STEPS[S.at];
      if (b.dataset.v && !s.many) return answer(S.at, b.dataset.v);
      if (b.dataset.v && s.many) { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); return; }
      if (b.id === 'multi-ok') return answer(S.at, $$('#opts .punch.on').map(x => x.dataset.v));
      if (b.id === 'multi-none') return answer(S.at, []);
      if (b.id === 'restart') { reset(); $('#talk').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      if (b.id === 'again') { finish(true); keep(); render(); $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    $('#rail').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b || b.disabled) return; S.at = +b.dataset.step; S.last = null; keep(); render(); });
    $('#back').onclick = () => { S.at = Math.max(0, S.at - 1); S.last = null; keep(); render(); };
    $('#fwd').onclick = () => { S.at = nextOpen(S.at + 1); if (S.at >= STEPS.length) { if (done()) finish(); else S.at = nextOpen(0); } keep(); render(); };
    $('#results').addEventListener('click', e => { if (e.target.closest('#close-sim')) { S.similar = null; keep(); render(); $('#talk').scrollIntoView({ block: 'start' }); } });
    $('#free').addEventListener('submit', e => {
      e.preventDefault(); const t = $('#say').value.trim(); if (!t) return;
      const p = engine.parse(t), got = STEPS.filter(s => p[s.key] && (s.key !== 'genres' || p.genres?.length) && !(s.key in S.a));
      if (p.boring) S.a.notBoring = true;
      if (!got.length && !p.avoid.length && !p.boring) { $('#hint').innerHTML = T('I didn’t catch a keyword there. Try words like tired, something funny, slow, under 90 minutes, or nothing too sad, or use the buttons.', '这句话我没认出关键词。试试"有点累""想看搞笑的""慢一点""90分钟以内""不要太悲伤"，或者直接点选项。'); return; }
      $('#hint').innerHTML = ''; S.said.push(t); $('#say').value = '';
      for (const s of got) S.a[s.key] = p[s.key];
      if (p.avoid.length) S.a.avoid = [...new Set([...(S.a.avoid || []), ...p.avoid])];
      const word = (s, v, zh) => [].concat(v).map(k => s.g === 'times' ? V.times[k][zh ? 1 : 0] : zh ? MF.zhOf(s.g, k) : (s.g === 'needs' ? k : k.toLowerCase())).join(zh ? '、' : ', ');
      const heard = [...got.map(s => [s.stub, word(s, p[s.key]), word(s, p[s.key], 1)]), ...(p.avoid.length ? [[['no', '不要'], p.avoid.map(k => k.toLowerCase()).join(', '), p.avoid.map(k => MF.zhOf('avoid', k)).join('、')]] : []), ...(p.boring ? [[['not', '不要'], 'boring', '无聊的']] : [])];
      S.last = p.mood === 'Exhausted' && p.boring ? ['Understood. Tonight we find something that doesn’t take much energy, but still has a story worth following.', '明白了。今晚我们找一部不需要太多精力，却依然有故事、有意思的电影。']
        : [`Noted: ${heard.map(h => `${h[0][0].toLowerCase()} ${h[1]}`).join('; ')}.`, `记下了：${heard.map(h => `${h[0][1]}${h[2]}`).join('；')}。`];
      S.at = nextOpen(0); if (S.at >= STEPS.length) finish(); keep(); render();
    });
  }
  const similar = id => { S.similar = id; keep(); location.hash = 'discover'; render(); requestAnimationFrame(() => $('#results').scrollIntoView({ block: 'start' })); };
  MF.assistant = { render, bind, similar, results, reset, STEPS };
}
