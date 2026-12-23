// core.js: namespace, bilingual helper, dates, LocalStorage.
window.MF = window.MF || {};
{
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // T('English', '中文') prints both; CSS shows the one that matches <html data-lang>.
  const T = (en, zh) => `<span class="en" lang="en">${en}</span><span class="zh" lang="zh-CN">${zh}</span>`;
  const lang = () => document.documentElement.dataset.lang || 'en';
  const pick = (en, zh) => (lang() === 'zh' ? zh : en);

  // ---- vocabulary shared by every module
  const V = {
    // How the viewer feels (asked at the box office and in the diary)
    moods: { Happy: '开心', Sad: '低落', Lonely: '孤独', Exhausted: '疲惫', Anxious: '焦虑', Confused: '迷茫', Peaceful: '平静', Excited: '兴奋' },
    // Film mood tags in movies.js, and moods saved by older versions of the diary
    filmMoods: { Happy: '开心', Lonely: '有点孤独', Tired: '疲惫', Curious: '好奇', Nostalgic: '怀旧', Restless: '坐不住' },
    needs: { comfort: '治愈', resonance: '共鸣', escape: '逃离现实', release: '释放情绪', think: '思考', thrill: '刺激', inspire: '振奋' },
    paces: { Slow: '慢', Gentle: '温柔', Gradual: '渐入佳境', Fast: '紧凑', Cerebral: '烧脑' },
    times: { u90: ['Under 90 minutes', '90 分钟以内'], m120: ['90–120 minutes', '90–120 分钟'], m150: ['120–150 minutes', '120–150 分钟'], o150: ['Over 150 minutes', '150 分钟以上'] },
    cinema: { classic: '经典老片', indie: '独立电影', studio: '商业大片', gem: '冷门佳作', new: '近年新片' },
    avoid: { tragic: '悲剧结局', violent: '暴力场面', disturbing: '沉重或不适的内容', bw: '黑白片', slow: '很慢的电影', Horror: '恐怖片', War: '战争片', Thriller: '惊悚片', Crime: '犯罪片', Musical: '歌舞片', Animation: '动画' },
    experiences: { 'Comforting': '治愈一点', 'Thought-provoking': '引人思考', 'Emotionally intense': '情感浓烈', 'Mysterious': '神秘悬疑', 'Escapist': '逃离现实' },
    genres: { 'Drama': '剧情', 'Romance': '爱情', 'Comedy': '喜剧', 'Sci-Fi': '科幻', 'Fantasy': '奇幻', 'Animation': '动画', 'Mystery': '悬疑', 'Thriller': '惊悚', 'Adventure': '冒险', 'Family': '家庭', 'Action': '动作', 'Crime': '犯罪', 'War': '战争', 'Musical': '歌舞', 'Horror': '恐怖' },
    pace: { Slow: '慢节奏', Balanced: '节奏适中', Fast: '快节奏' },
    time: { short: ['Under 90 minutes', '90 分钟以内'], medium: ['90–120 minutes', '90–120 分钟'], long: ['More than 120 minutes', '120 分钟以上'] },
    styles: { 'Classical / Piano': '古典 / 钢琴', 'Electronic / Synth': '电子 / 合成器', 'Ambient': '氛围', 'Orchestral': '管弦乐', 'Jazz': '爵士', 'Indie / Acoustic': '独立 / 原声' },
    tempo: { Slow: '慢', Medium: '中', Fast: '快' },
    atmosphere: { Calm: '平静', Melancholic: '忧郁', Dreamy: '梦幻', Energetic: '有活力', Tense: '紧张', Inspirational: '振奋' },
    feelings: { Calm: '平静', Moved: '被打动', Comforted: '被安慰', Inspired: '受启发', Thoughtful: '若有所思', Melancholic: '忧郁', Excited: '兴奋', Uneasy: '不安' },
    themes: { connection: '联结', solitude: '孤独', technology: '科技', longing: '思念', memory: '记忆', secrets: '秘密', travel: '旅途', 'second chances': '第二次机会', time: '时间', conversation: '对话', kindness: '善意', imagination: '想象', courage: '勇气', 'growing up': '成长', identity: '身份', family: '家庭', nature: '自然', childhood: '童年', dreams: '梦', fame: '名声', illusion: '幻象', evolution: '进化', 'the unknown': '未知', language: '语言', heartbreak: '心碎', class: '阶层', obsession: '执念', justice: '正义', failure: '失败', chance: '偶然', art: '艺术', loyalty: '忠诚', duty: '责任', freedom: '自由', survival: '生存', history: '历史', food: '食物', change: '改变', ageing: '老去', truth: '真相', community: '群体', power: '权力', sacrifice: '牺牲', watching: '注视', love: '爱', reinvention: '重塑', ambition: '野心', cinema: '电影', friendship: '友情', nostalgia: '怀旧', escape: '出走', redemption: '救赎', grief: '哀悼', routine: '日常', betrayal: '背叛', control: '控制', war: '战争', work: '工作', trust: '信任' },
  };
    const zhOf = (group, key) => V[group]?.[key] ?? (group === 'moods' ? V.filmMoods[key] : group === 'filmMoods' ? V.moods[key] : null) ?? key;
  const tr = (group, key) => T(esc(key), esc(zhOf(group, key)));
  const trPick = (group, key) => pick(key, zhOf(group, key));

  // ---- dates are always local days, never UTC
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());
  const dayNo = s => { const d = day(s); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const monday = s => addDays(s, -((day(s).getDay() + 6) % 7));
  const fmt = (s, o = { month: 'short', day: 'numeric', year: 'numeric' }) =>
    T(day(s).toLocaleDateString('en-US', o), day(s).toLocaleDateString('zh-CN', o));
  const month = s => s.slice(0, 7);
  const weekNo = s => { const t = day(addDays(monday(s), 3)), j = new Date(t.getFullYear(), 0, 4); return { year: t.getFullYear(), week: 1 + Math.round((dayNo(iso(t)) - dayNo(monday(iso(j))) - 3) / 7) }; };

  // ---- LocalStorage, with an in-memory fallback for blocked storage
  const KEY = 'moodflix.v1.', mem = {};
  const read = (k, d) => { try { const s = localStorage.getItem(KEY + k); return (s == null ? mem[k] : JSON.parse(s)) ?? d; } catch { return mem[k] ?? d; } };
  const write = (k, v) => { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };
  const listeners = [];
  const changed = what => listeners.forEach(f => f(what));

  const store = {
    read, write,
    onChange: f => listeners.push(f),
    // Sample mode swaps the diary for example entries without touching the real ones.
    get sampling() { return !!read('sample', null); },
    records() { return [...(read('sample', null) || read('records', []))].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt); },
    record(id) { return this.records().find(r => r.id === id); },
    saveRecord(r) {
      const list = this.sampling && r.id && this.record(r.id) ? 'sample' : 'records', now = Date.now();
      const all = read(list, []) || [];
      const i = all.findIndex(x => x.id === r.id);
      if (i >= 0) all[i] = { ...all[i], ...r, updatedAt: now };
      else { r = { ...r, id: 'r' + now.toString(36) + Math.random().toString(36).slice(2, 6), createdAt: now, updatedAt: now }; all.push(r); if (list === 'records') write('sample', null); }
      const ok = write(list, all); changed('records'); return ok;
    },
    deleteRecord(id) {
      const list = this.sampling ? 'sample' : 'records', all = read(list, []), i = all.findIndex(x => x.id === id);
      if (i < 0) return () => {};
      const [gone] = all.splice(i, 1); write(list, all); changed('records');
      return () => { const now = read(list, []) || []; now.push(gone); write(list, now); changed('records'); };
    },
    saved() { return read('saved', []); },
    isSaved(id) { return this.saved().includes(id); },
    toggleSaved(id) { const s = this.saved(), on = !s.includes(id); write('saved', on ? [id, ...s] : s.filter(x => x !== id)); changed('saved'); return on; },
    answers() { return read('answers', null); },             // last finished questionnaire
    setAnswers(a) { write('answers', { ...a, date: today() }); if (a.mood) { const l = read('moodlog', []); l.push({ date: today(), mood: a.mood }); write('moodlog', l.slice(-400)); } changed('answers'); },
    moodlog() { return this.sampling ? [] : read('moodlog', []); },
    seen() { return read('seen', {}); },                     // film id -> days it was recommended
    markSeen(ids) { const s = this.seen(), t = dayNo(today()); ids.forEach(i => (s[i] = [...(s[i] || []), t].filter(d => t - d < 14))); write('seen', s); },
    startSample() { write('sample', MF.sampleRecords()); changed('records'); },
    stopSample() { write('sample', null); changed('records'); },
    backup() { const o = {}; for (const k of ['records', 'saved', 'answers', 'moodlog', 'dotm', 'dotmPick']) o[k] = read(k, null); return JSON.stringify({ app: 'moodflix', version: 2, ...o }); },
    restore(text) {
      const o = JSON.parse(text);
      if (o.app !== 'moodflix' || !Array.isArray(o.records)) throw new Error('not a backup');
      const ok = o.records.filter(r => r && typeof r.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.date) && r.title && r.rating >= 1 && r.rating <= 5)
        .map(r => ({ ...r, genres: r.genres || [], feelings: r.feelings || [] }));
      write('records', ok); write('saved', (o.saved || []).filter(i => MF.film(i))); write('answers', o.answers || null); write('moodlog', o.moodlog || []); write('dotm', o.dotm || {}); write('dotmPick', o.dotmPick || {}); write('sample', null); changed('records'); return ok.length;
    },
    clear() { for (const k of ['records', 'saved', 'answers', 'moodlog', 'seen', 'sample', 'draft', 'daily', 'dotm', 'dotmPick']) write(k, null), (delete mem[k]); try { Object.keys(localStorage).filter(k => k.startsWith(KEY) && k !== KEY + 'lang').forEach(k => localStorage.removeItem(k)); } catch {} changed('records'); },
  };

  const byId = Object.fromEntries((MF.movies || []).map(m => [m.id, m]));
  Object.assign(MF, { esc, T, lang, pick, V, tr, trPick, zhOf, iso, day, addDays, today, dayNo, monday, month, fmt, weekNo, store, film: id => byId[id], $: (s, r = document) => r.querySelector(s), $$: (s, r = document) => [...r.querySelectorAll(s)] });
}
