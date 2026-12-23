// profile.js: entertainment personality, computed from logged films, saved films and assistant answers.
// It describes film taste. It is not a psychological test.
{
  const { store, film, V } = MF;
  const TYPES = [
    { id: 'observer', name: 'The Midnight Observer', zh: '午夜观察者', line: ['You find beauty in quiet rooms, complicated people and stories that are still there in the morning.', '你在安静的房间、复杂的人物和隔天还没散去的故事里找到美。'], sign: ["You don't just watch stories. You stay in their atmosphere.", '你不只是看故事，你会留在它的氛围里。'],
      like: { pace: { Slow: 3 }, atmosphere: { Calm: 2, Melancholic: 2 }, experiences: { 'Thought-provoking': 2 }, genres: { Drama: 1.2 }, style: { 'Ambient': 1.5, 'Classical / Piano': 1.5 }, moods: { Lonely: 1 } }, art: { bg: '#111', fg: '#f7f3ea', hot: '#d8241c', main: 'moon', side: ['camera', 'bird'], star: 'star1' } },
    { id: 'sunshine', name: 'The Sunshine Seeker', zh: '追光者', line: ['You go to the cinema to feel better, and you know exactly which films can do it.', '你走进电影院是为了变得更好，而且很清楚哪些电影做得到。'], sign: ['You collect warm endings and hand them out to friends.', '你收集温暖的结局，再分给朋友。'],
      like: { genres: { Comedy: 2.4, Family: 1.6, Musical: 1.6 }, experiences: { 'Comforting': 2.6 }, atmosphere: { Energetic: 1.4, Inspirational: 1.4 }, moods: { Happy: 2.4 }, style: { 'Indie / Acoustic': 1 } }, art: { bg: '#f2b51d', fg: '#111', hot: '#d8241c', main: 'sun', side: ['cup', 'popcorn'], star: 'star2' } },
    { id: 'dream', name: 'The Dream Chaser', zh: '追梦人', line: ['You like films where the door opens onto somewhere that should not be there.', '你喜欢那种一开门，就通向不该存在之处的电影。'], sign: ['Logic can wait outside until the lights come up.', '逻辑可以在门外等到灯亮。'],
      like: { genres: { Animation: 2.4, Fantasy: 2.4 }, atmosphere: { Dreamy: 3, Inspirational: 1 }, themes: { dreams: 2, imagination: 2, childhood: 1 }, moods: { Curious: .8, Nostalgic: .8 } }, art: { bg: '#5e58b8', fg: '#f7f3ea', hot: '#f2b51d', main: 'butterfly', side: ['iris', 'door'], star: 'star3' } },
    { id: 'detective', name: 'The Story Detective', zh: '故事侦探', line: ['You watch the edges of the frame, because that is where they hid it.', '你总盯着画面边缘，因为线索就藏在那里。'], sign: ['You knew. You will wait politely for everyone else.', '你早就知道了，只是礼貌地等大家反应过来。'],
      like: { genres: { Mystery: 2.6, Crime: 2, Thriller: 1.6 }, experiences: { 'Mysterious': 2.6 }, atmosphere: { Tense: 1.6 }, moods: { Curious: 2 }, themes: { truth: 1.5, obsession: 1 } }, art: { bg: '#f7f3ea', fg: '#111', hot: '#d8241c', main: 'eye', side: ['key', 'hand'], star: 'star1' } },
    { id: 'heart', name: 'The Heart Collector', zh: '心事收藏家', line: ['You remember films by where you were when they broke your heart.', '你记住一部电影的方式，是它让你心碎时你在哪里。'], sign: ['Two people almost say it. You will take that over any explosion.', '两个人差一点说出口，这比任何爆炸都动人。'],
      like: { genres: { Romance: 3, Drama: .8 }, experiences: { 'Emotionally intense': 2.4 }, atmosphere: { Melancholic: 1.6 }, moods: { Nostalgic: 2 }, themes: { longing: 2, love: 1.5, 'second chances': 1.5, memory: 1 } }, art: { bg: '#ef9fae', fg: '#111', hot: '#d8241c', main: 'heart', side: ['rose', 'clock'], star: 'star2' } },
    { id: 'escaper', name: 'The Reality Escaper', zh: '现实逃离者', line: ['Two hours, another planet, no signal. That is the whole plan.', '两个小时，另一个星球，没有信号，这就是全部计划。'], sign: ['You always sit near the exit that leads further in.', '你总坐在那个通往更深处的出口旁边。'],
      like: { genres: { 'Sci-Fi': 2.4, Action: 2, Adventure: 2 }, experiences: { 'Escapist': 2.6 }, pace: { Fast: 2 }, moods: { Restless: 2 }, style: { 'Electronic / Synth': 1.2 }, atmosphere: { Energetic: 1 } }, art: { bg: '#1c6fa8', fg: '#f7f3ea', hot: '#f2b51d', main: 'planet', side: ['rocket', 'city'], star: 'star3' } },
  ];
  const max = t => Object.values(t.like).reduce((s, o) => s + Math.max(...Object.values(o)) * 1.35, 0);
  const fit = (t, f) => { let s = 0; for (const k in t.like) for (const v of f[k] || []) s += t.like[k][v] || 0; return s / max(t); };
  const features = m => ({ genres: m.genres, pace: [m.pace], atmosphere: m.atmosphere, experiences: m.experiences, moods: m.moods, themes: m.themes, style: m.soundtrack?.style ? [m.soundtrack.style] : [] });

  // A viewer mood maps onto the film mood tag that suits it best.
  const tagOf = mood => { const f = MF.engine.MOODFIT[mood]; return f ? [Object.entries(f).sort((a, b) => b[1] - a[1])[0][0]] : []; };
  const NEEDEXP = { comfort: 'Comforting', think: 'Thought-provoking', release: 'Emotionally intense', resonance: 'Emotionally intense', thrill: 'Mysterious', escape: 'Escapist' };
  // Evidence list: [features, weight]. Logged films count most, then saved films, then the last answers.
  function evidence(records = store.records(), extras = true) {
    // Diary entries count most. Soundtrack style is read from the film's notes, never from old hand-typed diary fields.
    const e = records.map(r => { const m = film(r.filmId), f = m ? features(m) : { genres: r.genres, pace: [r.pace] }; if (r.moodBefore) f.moods = [...new Set([...(f.moods || []), ...tagOf(r.moodBefore)])]; return [f, Math.max(.15, 1 + (r.rating - 3) * .35) + (r.favorite ? .4 : 0)]; });
    if (extras) {
      if (!store.sampling) for (const id of store.saved()) if (film(id)) e.push([features(film(id)), .4]);
      const a = store.answers(); if (a && !store.sampling) e.push([{ moods: tagOf(a.mood), experiences: [a.experience || NEEDEXP[a.need]].filter(Boolean), atmosphere: a.need === 'inspire' ? ['Inspirational'] : [], genres: a.genres || [], pace: [{ Gentle: 'Slow', Gradual: 'Balanced', Cerebral: 'Balanced' }[a.pace] || a.pace] }, .5]);
    }
    return e;
  }
  function personality(records, extras) {
    const e = evidence(records, extras); if (!e.length) return null;
    const w = e.reduce((s, x) => s + x[1], 0);
    let r = TYPES.map(t => ({ type: t, s: e.reduce((s, [f, k]) => s + k * fit(t, f), 0) / w }));
    const sum = r.reduce((s, x) => s + x.s ** 2, 0) || 1;
    r = r.map(x => ({ ...x, share: Math.round(100 * x.s ** 2 / sum) })).sort((a, b) => b.s - a.s);
    return { top: r[0].type, ranked: r, films: e.length };
  }
  const count = (list, get) => { const c = {}; for (const r of list) for (const v of [].concat(get(r) ?? []).filter(Boolean)) c[v] = (c[v] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };
  MF.profile = { TYPES, personality, count, fit, features };
}
