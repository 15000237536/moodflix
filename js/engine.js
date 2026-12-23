// engine.js: the recommendation engine. Pure functions over MF.movies and the user's records.
//   Score = 0.25 Mood + 0.20 Need + 0.20 Genre & cinema + 0.10 Pace + 0.10 Length + 0.15 History   (each part 0–100)
//   Length limits and every exclusion are hard filters: a film that breaks one is never shown.
{
  const { V, store, film, today, dayNo, day, addDays } = MF;
  const WEIGHTS = { mood: .25, need: .20, genre: .20, pace: .10, duration: .10, history: .15 };
  const PARTS = { mood: ['Mood', '心情'], need: ['What you need', '情绪需求'], genre: ['Genre & cinema', '类型与影院'], pace: ['Pace', '节奏'], duration: ['Length', '时长'], history: ['Your history', '历史偏好'] };

  // How well each film mood tag suits the way the viewer feels (1 = made for it).
  const MOODFIT = {
    Happy: { Happy: 1, Restless: .45, Curious: .45 }, Sad: { Lonely: .85, Nostalgic: .65, Tired: .4 }, Lonely: { Lonely: 1, Nostalgic: .6, Tired: .3 },
    Exhausted: { Tired: 1, Happy: .45, Nostalgic: .35 }, Anxious: { Tired: .6, Happy: .55, Nostalgic: .4 }, Confused: { Curious: .75, Lonely: .5, Nostalgic: .45 },
    Peaceful: { Tired: .6, Nostalgic: .6, Curious: .45, Happy: .4 }, Excited: { Restless: 1, Happy: .7, Curious: .6 },
    // answers saved by the five-question version
    Tired: { Tired: 1, Happy: .4 }, Curious: { Curious: 1, Restless: .5 }, Nostalgic: { Nostalgic: 1, Lonely: .55 }, Restless: { Restless: 1, Curious: .5 },
  };
  // What each need looks for in a film's experience, atmosphere and mood tags.
  const NEED = {
    comfort: { exp: { 'Comforting': 1 }, atm: { Calm: .55, Inspirational: .45 } },
    resonance: { exp: { 'Emotionally intense': .8, 'Thought-provoking': .45 }, atm: { Melancholic: .7 }, mood: { Lonely: .5, Nostalgic: .5 } },
    escape: { exp: { 'Escapist': 1 }, atm: { Dreamy: .55, Energetic: .45 } },
    release: { exp: { 'Emotionally intense': 1 }, atm: { Melancholic: .5 } },
    think: { exp: { 'Thought-provoking': 1, 'Mysterious': .55 } },
    thrill: { exp: { 'Mysterious': .85, 'Escapist': .4 }, atm: { Tense: .85, Energetic: .75 }, pace: { Fast: .5 } },
    inspire: { atm: { Inspirational: 1, Energetic: .45 }, exp: { 'Comforting': .3 } },
  };
  const PACEFIT = { Slow: { Slow: 1, Balanced: .4, Fast: 0 }, Gentle: { Slow: .85, Balanced: .8, Fast: .1 }, Gradual: { Balanced: 1, Slow: .65, Fast: .35 }, Fast: { Fast: 1, Balanced: .45, Slow: 0 }, Balanced: { Balanced: 1, Slow: .45, Fast: .45 } };
  const TIME = { u90: [0, 90], m120: [90, 120], m150: [120, 150], o150: [150, 999], short: [0, 89], medium: [90, 120], long: [121, 999] };
  const best = (tbl, list = []) => Math.max(0, ...list.map(x => tbl?.[x] || 0));
  const cinemaOf = m => [m.year < 1980 && 'classic', m.year >= 2015 && 'new', m.kind, m.gem && 'gem'].filter(Boolean);

  const moodScore = (m, a) => {
    if (!a.mood) return 60;
    let s = best(MOODFIT[a.mood], m.moods);
    if (a.mood === 'Anxious' && m.atmosphere.includes('Tense') && a.need !== 'thrill') s *= .55;   // anxious: go easy on tension
    if (a.mood === 'Exhausted' && m.runtime > 140) s *= .8;
    return 100 * s;
  };
  const needScore = (m, a) => {
    const need = a.need || { 'Comforting': 'comfort', 'Thought-provoking': 'think', 'Emotionally intense': 'release', 'Mysterious': 'thrill', 'Escapist': 'escape' }[a.experience];
    if (!need) return 60;
    const n = NEED[need], e = best(n.exp, m.experiences), t = best(n.atm, m.atmosphere), mo = best(n.mood, m.moods);
    return 100 * Math.min(1, Math.max(e, .85 * t, .7 * mo) + (e && t ? .15 : 0) + .1 * (n.pace?.[m.pace] || 0));
  };
  const genreScore = (m, a) => {
    const g = a.genres || [], c = a.cinema || [];
    if (!g.length && !c.length) return 60;
    const hit = m.genres.filter(x => g.includes(x)).length;
    const gs = !g.length ? 60 : hit ? Math.min(100, 70 + 30 * hit / Math.min(g.length, m.genres.length)) : 0;
    const cs = !c.length ? 60 : cinemaOf(m).some(x => c.includes(x)) ? 100 : 20;
    return g.length && c.length ? .75 * gs + .25 * cs : g.length ? gs : cs;
  };
  const paceScore = (m, a) => {
    if (!a.pace) return a.notBoring && m.pace === 'Slow' ? 30 : 60;
    if (a.pace === 'Cerebral') return m.experiences.some(x => x === 'Thought-provoking' || x === 'Mysterious') ? 100 : 30;
    let s = PACEFIT[a.pace]?.[m.pace] ?? .5;
    if (a.pace === 'Gentle' && !m.atmosphere.includes('Tense')) s = Math.min(1, s + .15);
    if (a.notBoring && m.pace === 'Slow') s *= .5;              // "tired, but nothing boring"
    return 100 * s;
  };
  const durationScore = (m, a) => {
    if (!a.time) return 60;
    const [lo, hi] = TIME[a.time];
    if (m.runtime > hi) return 0;
    return m.runtime >= lo - 15 ? 100 : 75;                  // fits; a lot shorter than the time you have is still fine
  };

  // ---- hard filters
  const maxTime = a => (a.time ? TIME[a.time][1] : 999);
  function blocked(m, a) {
    const why = [];
    if (m.runtime > maxTime(a)) why.push('time');
    for (const x of a.avoid || []) {
      if (V.genres[x] && m.genres.includes(x)) why.push(x);
      else if (x === 'slow' && m.pace === 'Slow') why.push(x);
      else if ((m.flags || []).includes(x)) why.push(x);
      else if ((x === 'Melancholic' || x === 'Tense') && m.atmosphere[0] === x) why.push(x);   // from typed "nothing sad / scary"
    }
    return why;
  }

  // Taste from the diary and saved films. Soundtrack style comes from the film's own notes only.
  const taste = () => {
    const t = { genres: {}, pace: {}, atmosphere: {}, style: {}, n: 0 };
    const add = (k, v, w) => { const e = (t[k][v] ??= [0, 0]); e[0] += w; e[1]++; };
    const learn = (m, w) => { (m.genres || []).forEach(g => add('genres', g, w)); if (m.pace) add('pace', m.pace, w); (m.atmosphere || []).forEach(g => add('atmosphere', g, w)); if (m.soundtrack?.style) add('style', m.soundtrack.style, w); t.n++; };
    for (const r of store.records()) { const m = film(r.filmId); learn({ genres: r.genres, pace: r.pace, atmosphere: m?.atmosphere, soundtrack: m?.soundtrack }, (r.rating - 2.5) / 2.5 + (r.favorite ? .3 : 0)); }
    for (const id of store.saved()) if (film(id)) learn(film(id), .5);
    return t;
  };
  const historyScore = (m, t) => {
    if (!t.n) return 50;
    const f = (k, vs) => { const x = vs.map(v => t[k][v]).filter(Boolean).map(([s, n]) => s / n * Math.min(1, .5 + n / 4)); return x.length ? x.reduce((a, b) => a + b, 0) / vs.length : 0; };
    const s = .4 * f('genres', m.genres) + .2 * f('pace', [m.pace]) + .25 * f('atmosphere', m.atmosphere) + .15 * (m.soundtrack ? f('style', [m.soundtrack.style]) : 0);
    return Math.max(0, Math.min(100, 50 + 50 * Math.tanh(1.3 * s)));
  };

  const score = (m, a, t = taste()) => {
    const parts = { mood: moodScore(m, a), need: needScore(m, a), genre: genreScore(m, a), pace: paceScore(m, a), duration: durationScore(m, a), history: historyScore(m, t) };
    const total = Object.entries(WEIGHTS).reduce((s, [k, w]) => s + w * parts[k], 0);
    return { film: m, parts, score: Math.round(total), raw: total };
  };

  const overlap = (a = [], b = []) => { const s = a.filter(x => b.includes(x)).length; return s / (a.length + b.length - s || 1); };
  const likeness = (a, b) => .3 * overlap(a.genres, b.genres) + .2 * overlap(a.moods, b.moods) + .15 * overlap(a.atmosphere, b.atmosphere) + .2 * overlap(a.themes, b.themes) + .1 * (a.pace === b.pace) + .05 * (!!a.soundtrack && a.soundtrack.style === b.soundtrack?.style);
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // Three different tickets: the closest match, a different emotional route, and a wild card.
  function recommend(a, { remember = true, exclude = [], round = 0 } = {}) {
    const t = taste(), seen = store.seen(), watched = new Set(store.records().map(r => r.filmId)), skip = new Set(exclude);
    const allowed = MF.movies.filter(m => !blocked(m, a).length);
    let pool = allowed.filter(m => !watched.has(m.id) && !skip.has(m.id));
    if (pool.length < 3) pool = allowed.filter(m => !skip.has(m.id));
    if (pool.length < 3) pool = allowed;
    const list = pool.map(m => ({ ...score(m, a, t), again: Math.min(3, (seen[m.id] || []).length) }))
      .map(x => ({ ...x, rank: x.raw - x.again * 6 })).sort((x, y) => y.rank - x.rank || x.film.title.localeCompare(y.film.title));
    const out = [];
    if (list[0]) out.push({ ...list[0], role: 'first' });
    const f = out[0]?.film;
    const second = list.slice(1, 16).filter(x => x.film.director !== f.director)
      .map(x => ({ x, v: x.rank - 28 * likeness(f, x.film) - (x.film.experiences[0] === f.experiences[0] ? 8 : 0) - (x.film.atmosphere[0] === f.atmosphere[0] ? 5 : 0) }))
      .sort((p, q) => q.v - p.v)[0]?.x;
    if (second) out.push({ ...second, role: 'second' });
    const top = list[0]?.rank ?? 0, salt = JSON.stringify(a) + today() + round;
    const wild = list.filter(x => !out.some(o => o.film.id === x.film.id || o.film.director === x.film.director) && x.rank >= top - 32)
      .map(x => ({ x, v: (1 - Math.max(...out.map(o => likeness(o.film, x.film)))) + (x.film.gem ? .15 : 0) + (a.genres?.length && !x.film.genres.some(g => a.genres.includes(g)) ? .08 : 0) + (hash(x.film.id + salt) % 100) / 400 + x.rank / 400 }))
      .sort((p, q) => q.v - p.v)[0]?.x;
    if (wild) out.push({ ...wild, role: 'wild' });
    if (remember) store.markSeen(out.map(x => x.film.id));
    return { picks: out.map(x => ({ ...x, why: explain(x, a, out) })), allowed: allowed.length, total: MF.movies.length };
  }

  // ---- explanations, assembled only from what actually matched
  const ROLE = {
    first: ['The first choice', '首选', 'It fits tonight most closely.', '它最贴近你今晚的状态。'],
    second: ['Another perspective', '另一个角度', 'A different route through the same mood.', '换一条路，走进同样的心情。'],
    wild: ['Wild card', '意外之选', 'Something you might not have picked yourself.', '一部你可能不会自己挑的电影。'],
  };
  const MOODWORD = { Happy: ['in a good mood', '心情不错'], Sad: ['feeling low', '有点低落'], Lonely: ['feeling lonely', '有些孤独'], Exhausted: ['worn out', '很累'], Anxious: ['anxious', '有些焦虑'], Confused: ['a little lost', '有点迷茫'], Peaceful: ['calm', '很平静'], Excited: ['excited', '很兴奋'], Tired: ['tired', '疲惫'], Curious: ['curious', '好奇'], Nostalgic: ['nostalgic', '怀旧'], Restless: ['restless', '坐不住'] };
  const NEEDWORD = { comfort: ['something comforting', '治愈一点'], resonance: ['a film that understands you', '能产生共鸣的'], escape: ['a way out of here', '离开现实一会儿'], release: ['a good cry, or a big feeling', '把情绪释放出来'], think: ['something to think about', '可以思考的'], thrill: ['a thrill', '刺激一点'], inspire: ['a lift', '振奋一下'] };
  const HITWORD = { 'Comforting': ['warm-hearted', '很暖心'], 'Thought-provoking': ['full of ideas', '充满想法'], 'Emotionally intense': ['emotionally strong', '情感很浓烈'], 'Mysterious': ['full of mystery', '充满悬念'], 'Escapist': ['transporting', '能把人带去别处'], Calm: ['calm', '很平静'], Melancholic: ['tender and melancholic', '温柔又忧郁'], Dreamy: ['dreamy', '很梦幻'], Energetic: ['full of energy', '充满活力'], Tense: ['tense', '很紧张'], Inspirational: ['uplifting', '振奋人心'] };
  const PACEWORD = { Slow: ['slow', '慢'], Balanced: ['steady', '适中'], Fast: ['fast', '快'] };
  const CINEWORD = { classic: ['a classic', '一部经典老片'], new: ['a recent film', '一部近年的新片'], indie: ['an independent film', '一部独立电影'], studio: ['a big-screen studio film', '一部商业大片'], gem: ['a lesser-known gem', '一部冷门佳作'] };
  function explain(x, a, out = []) {
    const { film: m, parts, role } = x, en = [], zh = [];
    const tag = Object.keys(MOODFIT[a.mood] || {}).find(k => m.moods.includes(k));
    if (a.mood && tag && parts.mood >= 40) { const w = MOODWORD[a.mood]; en.push(`You are ${w[0]}, and this one is tagged as good company for ${tag.toLowerCase()} nights.`); zh.push(`你现在${w[1]}，这部被我们标为适合"${V.filmMoods[tag]}"时看的电影。`); }
    const need = a.need && NEEDWORD[a.need];
    if (need && parts.need >= 60) { const hit = [...m.experiences, ...m.atmosphere].find(v => { const n = NEED[a.need]; return n.exp?.[v] || n.atm?.[v]; }), d = HITWORD[hit]; en.push(`You asked for ${need[0]}${d ? `, and this one is ${d[0]}` : ''}.`); zh.push(`你想要${need[1]}的电影${d ? `，而这部${d[1]}` : ''}。`); }
    const g = m.genres.filter(v => a.genres?.includes(v)), c = cinemaOf(m).filter(v => a.cinema?.includes(v));
    if (g.length || c.length) {
      const ge = g.join(' and ').toLowerCase(), gz = g.map(v => V.genres[v]).join('、') + '片', ce = c.length && CINEWORD[c[0]], ar = ce && /^an? /.test(ce[0]) ? ce[0] : ce && ce[0];
      if (g.length && ce) { en.push(`It is the ${ge} you were after, and ${ar}.`); zh.push(`它是你想看的${gz}，也是${ce[1]}。`); }
      else if (g.length) { en.push(`It is the ${ge} you were after.`); zh.push(`它是你想看的${gz}。`); }
      else { en.push(`It is ${ar}, as you asked.`); zh.push(`它是${ce[1]}，正合你意。`); }
    }
    const p = PACEWORD[m.pace];
    if (a.time) { const lo = TIME[a.time][0], fit = m.runtime >= lo - 15; en.push(fit ? `It runs ${m.runtime} minutes, within the ${V.times[a.time][0].toLowerCase()} you have, at a ${p[0]} pace.` : `At ${m.runtime} minutes it fits easily into your evening, at a ${p[0]} pace.`); zh.push(fit ? `片长 ${m.runtime} 分钟，在你的时间之内，节奏${p[1]}。` : `只有 ${m.runtime} 分钟，轻松放进今晚，节奏${p[1]}。`); }
    else if (a.pace && parts.pace >= 80) { en.push(`The pace is ${p[0]}, as you asked.`); zh.push(`节奏${p[1]}，正是你想要的。`); }
    if (parts.history >= 62) { en.push('It is also close to films you rated highly or saved.'); zh.push('它也接近你打过高分或收藏的电影。'); }
    if (role === 'second' && out[0]) { const d = m.atmosphere[0] !== out[0].film.atmosphere[0]; en.push(d ? `Where ${out[0].film.title} is ${out[0].film.atmosphere[0].toLowerCase()}, this is ${m.atmosphere[0].toLowerCase()}.` : `A different director and a different story from ${out[0].film.title}.`); zh.push(d ? `如果说《${out[0].film.titleZh}》偏${V.atmosphere[out[0].film.atmosphere[0]]}，这部则偏${V.atmosphere[m.atmosphere[0]]}。` : `和《${out[0].film.titleZh}》出自不同导演，讲的是另一种故事。`); }
    if (role === 'wild') { const th = m.themes[0]; en.push(`The wild card: ${m.gem ? 'not many people have seen it, ' : ''}a story about ${th}.`); zh.push(`意外之选：${m.gem ? '看过的人不多，' : ''}讲的是关于${V.themes[th] || th}的故事。`); }
    if (!en.length) { en.push(`A wider guess: a ${m.atmosphere[0].toLowerCase()} story about ${m.themes[0]}.`); zh.push(`一个稍远的猜测：氛围${V.atmosphere[m.atmosphere[0]]}，关于${V.themes[m.themes[0]] || m.themes[0]}。`); }
    return { en: en.join(' '), zh: zh.join('') };
  }

  const similar = (id, n = 6) => { const m = film(id); return MF.movies.filter(x => x.id !== id).map(x => ({ film: x, s: likeness(m, x), shared: [...m.themes.filter(t => x.themes.includes(t)).map(t => ['themes', t]), ...m.moods.filter(t => x.moods.includes(t)).map(t => ['filmMoods', t]), ...m.genres.filter(t => x.genres.includes(t)).map(t => ['genres', t])] })).sort((a, b) => b.s - a.s).slice(0, n); };

  // ---- Daily Pick: the same film for everyone on a given date, a theme for each weekday
  const NIGHTS = [
    { en: 'Slow Sunday', zh: '慢速星期日', why: ['Sunday is for films that take their time.', '星期日留给不赶时间的电影。'], ok: m => m.pace === 'Slow' },
    { en: 'Gentle Monday', zh: '温柔星期一', why: ['Monday was long enough. This one is on your side.', '星期一已经够长了，这部站在你这边。'], ok: m => m.experiences.includes('Comforting') },
    { en: 'Long-thought Tuesday', zh: '思考星期二', why: ['Tuesday is quiet enough to think something through.', '星期二足够安静，适合想清楚一件事。'], ok: m => m.experiences.includes('Thought-provoking') },
    { en: 'Mystery Wednesday', zh: '悬疑星期三', why: ['Halfway through the week, a question to keep you awake.', '一周过半，来一个让你睡不着的问题。'], ok: m => m.experiences.includes('Mysterious') },
    { en: 'Time-machine Thursday', zh: '时光机星期四', why: ['Thursday goes back: tonight is from 1999 or earlier.', '星期四往回走：今晚只放 1999 年及以前的电影。'], ok: m => m.year < 2000 },
    { en: 'Escape-hatch Friday', zh: '逃跑星期五', why: ['The week is over. Leave by the nearest exit.', '这周结束了，从最近的出口离开。'], ok: m => m.experiences.includes('Escapist') },
    { en: 'Big-feeling Saturday', zh: '浓烈星期六', why: ['No alarm tomorrow, so tonight can hurt a little.', '明天没有闹钟，今晚可以难过一点。'], ok: m => m.experiences.includes('Emotionally intense') },
  ];
  const slot = (date, skip = 0) => {
    const wd = day(date).getDay(), pool = MF.movies.filter(NIGHTS[wd].ok).sort((a, b) => hash(a.id + wd) - hash(b.id + wd));
    return pool[(Math.floor((dayNo(date) + 4 - wd) / 7) + skip) % pool.length];
  };
  function daily(date = today()) {
    const night = NIGHTS[day(date).getDay()], before = slot(addDays(date, -1));
    let m = slot(date); if (m === before) m = slot(date, 5);
    if (date === today() && store.read('daily', null)?.date !== date) store.write('daily', { date, id: m.id });
    return { film: m, night, date };
  }
  // Editor's choice: six films for the week, one per corner of the shelf, the same for everyone.
  function editors(date = today()) {
    const wk = Math.floor((dayNo(date) + 3) / 7), tonight = daily(date).film.id, used = new Set([tonight]), dirs = new Set();
    const lanes = [m => m.year < 1970, m => m.gem, m => m.genres.includes('Animation'), m => m.genres.includes('Romance'), m => m.experiences.includes('Mysterious') || m.experiences.includes('Escapist'), m => m.year >= 2010];
    return lanes.map((ok, i) => { const l = MF.movies.filter(m => ok(m) && !used.has(m.id) && !dirs.has(m.director)).sort((a, b) => hash(a.id + wk + i) - hash(b.id + wk + i)); const m = l[0]; if (m) { used.add(m.id); dirs.add(m.director); } return m; }).filter(Boolean);
  }

  // ---- For You: taste only, plus tonight's mood if there is one. Stable within a day.
  function forYou(n = 3) {
    const t = taste(); if (!t.n) return [];
    const watched = new Set(store.records().map(r => r.filmId)), a = store.answers(), mood = a?.date === today() ? a : null, d = today(), pick = daily().film.id;
    const liked = [...store.records().filter(r => r.rating >= 4 && film(r.filmId)).map(r => film(r.filmId)), ...store.saved().map(film).filter(Boolean)];
    const saved = new Set(store.saved()), dirs = new Set();
    return MF.movies.filter(m => !watched.has(m.id) && m.id !== pick && !saved.has(m.id))
      .map(m => ({ film: m, s: historyScore(m, t) + (mood ? .35 * moodScore(m, mood) : 0) + hash(m.id + d) % 9 }))
      .sort((x, y) => y.s - x.s).filter(x => !dirs.has(x.film.director) && dirs.add(x.film.director)).slice(0, n)
      .map(x => ({ ...x, because: liked.map(l => [likeness(l, x.film), l]).sort((p, q) => q[0] - p[0])[0]?.[1] }));
  }

  // ---- Plain keyword matching for the text box (English and Chinese). Rules, not AI.
  const WORDS = {
    mood: { Happy: /\b(happy|good mood|great|cheerful|joyful)\b|开心|高兴|快乐|心情好/i, Sad: /\b(sad|down|blue|low|heartbroken|upset)\b|难过|低落|伤心|失恋|不开心|丧/i, Lonely: /\b(lonely|alone|by myself)\b|孤独|孤单|寂寞|一个人/i, Exhausted: /\b(tired|exhausted|sleepy|worn out|drained|burnt? out)\b|累|疲惫|困|没精神/i, Anxious: /\b(anxious|stressed|nervous|worried|panic\w*)\b|焦虑|紧张|压力|担心|烦/i, Confused: /\b(confused|lost|stuck|uncertain)\b|迷茫|困惑|不知道|纠结/i, Peaceful: /\b(calm|peaceful|relaxed|chill)\b|平静|放松|安静|惬意/i, Excited: /\b(excited|hyped|energetic|pumped|restless)\b|兴奋|激动|精力|坐不住/i },
    need: { comfort: /\b(comfort\w*|cosy|cozy|warm|gentle|healing|feel-?good|light)\b|治愈|温暖|温柔|轻松|暖心/i, resonance: /\b(relat\w*|understand|resonat\w*)\b|共鸣|懂我|感同身受/i, escape: /\b(escap\w*|another world|forget|away)\b|逃离|忘掉|另一个世界|出逃/i, release: /\b(cry|emotional|let it out|tears)\b|哭|发泄|释放|催泪|宣泄/i, think: /\b(think|thoughtful|deep|smart|philosoph\w*|mind-?bending)\b|思考|深度|哲|烧脑/i, thrill: /\b(thrill\w*|exciting|adrenaline|suspense|tense)\b|刺激|惊险|紧张刺激|悬念/i, inspire: /\b(inspir\w*|uplift\w*|motivat\w*|hope\w*)\b|励志|振奋|鼓舞|希望/i },
    pace: { Slow: /\b(slow|quiet)\b|慢节奏|慢一点|安静的/i, Gentle: /\b(gentle|soft|easy)\b|温柔|舒缓|不费力|不累/i, Fast: /\b(fast|action-packed|pacy|quick-moving)\b|快节奏|紧凑|节奏快/i, Cerebral: /\b(puzzle|mind-?bending|complex|cerebral)\b|烧脑|复杂|动脑/i },
    time: { u90: /\b(short|under (an hour and a half|90)|an hour|quick)\b|短片?|一个小时|90\s*分钟(以内|内)/i, m120: /\b(two hours|under (two hours|120))\b|两个?小时(以内|内)?/i, m150: /\b(two and a half hours|under 150)\b|两个半小时/i, o150: /\b(long|epic|all night|over (two and a half hours|150))\b|很长|史诗|整晚|一整晚/i },
  };
  const GENREWORD = { 'Drama': /drama|剧情/i, 'Romance': /roman(ce|tic)|love story|爱情|浪漫/i, 'Comedy': /comed|funny|laugh|喜剧|搞笑|好笑/i, 'Sci-Fi': /sci-?fi|science fiction|space|科幻|太空/i, 'Fantasy': /fantasy|奇幻|魔幻/i, 'Animation': /animat|anime|cartoon|动画|动漫/i, 'Mystery': /mystery|detective|悬疑|推理/i, 'Thriller': /thriller|惊悚/i, 'Adventure': /adventure|冒险/i, 'Family': /family film|with (my )?(kids|family)|家庭|合家欢/i, 'Action': /action|动作/i, 'Crime': /crime|gangster|犯罪|黑帮/i, 'War': /\bwar\b|战争/i, 'Musical': /musical|singing|歌舞|音乐剧/i, 'Horror': /horror|scary|恐怖/i };
  function parse(text) {
    const avoid = [], no = /(?:\bnot\b|\bno\b|\bnothing\b|\bwithout\b|don'?t want|不要|不想看?|别|不太?)[^,.;，。；]{0,24}/gi;
    const negs = text.match(no) || [];
    for (const s of negs) {
      if (/sad|depress|melanchol|heavy|tragic|难过|悲|沉重|忧郁|虐/i.test(s)) avoid.push('tragic');
      if (/violen|blood|gore|暴力|血腥|打打杀杀/i.test(s)) avoid.push('violent');
      if (/scary|horror|吓人|恐怖/i.test(s)) avoid.push('Horror');
      if (/disturb|dark|压抑|不适|黑暗/i.test(s)) avoid.push('disturbing');
      if (/black.?and.?white|黑白/i.test(s)) avoid.push('bw');
      if (/slow|慢/i.test(s)) avoid.push('slow');
      for (const g in GENREWORD) if (GENREWORD[g].test(s) && !/love|爱/i.test(s)) avoid.push(g);
    }
    const clean = text.replace(no, ' '), a = { avoid: [...new Set(avoid)], boring: negs.some(s => /boring|dull|无聊|闷/i.test(s)) };
    for (const k in WORDS) for (const v in WORDS[k]) if (!a[k] && WORDS[k][v].test(clean)) a[k] = v;
    const g = Object.keys(GENREWORD).filter(k => GENREWORD[k].test(clean) && !a.avoid.includes(k)); if (g.length) a.genres = g.slice(0, 4);
    return a;
  }

  MF.engine = { WEIGHTS, PARTS, score, recommend, explain, similar, likeness, daily, editors, forYou, parse, taste, historyScore, NIGHTS, hash, blocked, cinemaOf, ROLE, TIME, MOODFIT };
}
