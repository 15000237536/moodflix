// director.js: Director of the Month and the director theme system for My Cinema.
// The month's director is calculated from that month's diary only:
//   score = 0.40 films watched + 0.25 of those saved + 0.20 average rating + 0.15 marked favourite
// At least two logged films by the same director are needed. Past months are frozen once calculated.
{
  const { store, film, today, month, pick } = MF;

  // Names. zh: Chinese name used in Chinese mode, native: how the name is written in the director's own language.
  const PEOPLE = {
    'Wong Kar-wai': { zh: '王家卫', native: '王家衛', from: ['Hong Kong', '香港'] }, 'Wes Anderson': { zh: '韦斯·安德森', from: ['United States', '美国'] },
    'Akira Kurosawa': { zh: '黑泽明', native: '黒澤明', from: ['Japan', '日本'] }, 'Sofia Coppola': { zh: '索菲亚·科波拉', from: ['United States', '美国'] },
    'Hayao Miyazaki': { zh: '宫崎骏', native: '宮崎駿', from: ['Japan', '日本'] }, 'Alfred Hitchcock': { zh: '阿尔弗雷德·希区柯克', from: ['United Kingdom', '英国'] },
    'Christopher Nolan': { zh: '克里斯托弗·诺兰' }, 'Bong Joon-ho': { zh: '奉俊昊', native: '봉준호' }, 'Ang Lee': { zh: '李安' }, 'Satoshi Kon': { zh: '今敏', native: '今敏' },
    'Damien Chazelle': { zh: '达米恩·查泽雷' }, 'Céline Sciamma': { zh: '瑟琳·席安玛' }, 'Henry Selick': { zh: '亨利·塞利克' }, 'Alfonso Cuarón': { zh: '阿方索·卡隆' },
    'Spike Jonze': { zh: '斯派克·琼斯' }, 'Richard Linklater': { zh: '理查德·林克莱特' }, 'Jean-Pierre Jeunet': { zh: '让-皮埃尔·热内' }, 'Ridley Scott': { zh: '雷德利·斯科特' },
    'Stanley Kubrick': { zh: '斯坦利·库布里克' }, 'Denis Villeneuve': { zh: '丹尼斯·维伦纽瓦' }, 'Michel Gondry': { zh: '米歇尔·冈瑞' }, 'Edward Yang': { zh: '杨德昌' },
    'Chen Kaige': { zh: '陈凯歌' }, 'Zhang Yimou': { zh: '张艺谋' }, 'Yasujirō Ozu': { zh: '小津安二郎', native: '小津安二郎' }, 'Orson Welles': { zh: '奥逊·威尔斯' }, 'Jiang Wen': { zh: '姜文' },
  };
  const zhName = d => PEOPLE[d]?.zh || d;

  // Each theme is data: colours, type, layout, image shape, texture, motion and the words for its exhibition.
  const THEMES = {
    wkw: { director: 'Wong Kar-wai', name: ['Neon Nostalgia', '霓虹怀旧'], layout: 'asym', shape: 'tall', texture: 'grain', motion: 'smear',
      palette: [['#0E3B3C', 'Aquarium teal', '鱼缸青'], ['#2E7D77', 'Jade glass', '玉色玻璃'], ['#E4632B', 'Goldfish orange', '金鱼橙'], ['#8E1F24', 'Lantern red', '灯笼红'], ['#E9D28A', 'Subtitle yellow', '字幕黄']],
      sig: ['Time is the subject. Lovers miss each other by a minute, a door, a year; the camera smears the night into colour while a pop song plays one more time.', '时间就是主题。恋人们错过彼此，差一分钟、一扇门、一年；镜头把夜晚抹成色块，一首流行歌又重放了一遍。'],
      lang: [['Composition', '构图', 'Faces framed through doorways, mirrors, bars and glass; people pushed to the edge of the frame.', '透过门框、镜子、栏杆和玻璃取景，人物常被挤到画面边缘。'], ['Light', '光线', 'Saturated reds and greens, neon and practical lamps, rooms that feel humid.', '浓烈的红与绿，霓虹和室内灯光，空气里仿佛有湿气。'], ['Camera', '镜头', 'Handheld at night, slowed shutter that stretches movement into streaks.', '夜间手持拍摄，降低快门速度，让动作拖出残影。'], ['Editing', '剪辑', 'Voice-over that wanders, dates and clocks on screen, repeated songs and gestures.', '游离的旁白，银幕上的日期与时钟，反复出现的歌曲和动作。']] },
    wes: { director: 'Wes Anderson', name: ['Pastel Storybook', '粉彩故事书'], layout: 'sym', shape: 'frame', texture: 'paper', motion: 'precise',
      palette: [['#E8B4B0', 'Hotel pink', '酒店粉'], ['#F2DCB3', 'Pastry cream', '奶油酥'], ['#A9C7DE', 'Powder blue', '粉蓝'], ['#5B3A6E', 'Bellhop violet', '门童紫'], ['#C9A24B', 'Brass', '黄铜']],
      sig: ['Everything is placed: centred frames, flat facades, a tidy little world built to the millimetre, so the sadness inside it lands softly.', '一切都被摆放得刚刚好：居中的画面、平整的立面、精确到毫米的小世界，于是其中的忧伤落得很轻。'],
      lang: [['Composition', '构图', 'Strict symmetry and one-point perspective; characters face the lens.', '严格对称、单点透视，人物常常正对镜头。'], ['Colour', '色彩', 'Pastel palettes chosen film by film, costumes matched to the walls.', '每部电影都有自己的粉彩色板，服装与墙面相互呼应。'], ['Camera', '镜头', 'Whip pans, lateral tracking shots, overhead inserts of hands and objects.', '快速甩镜、横向跟拍、俯拍手部与物件的插入镜头。'], ['Structure', '结构', 'Chapter cards, stories inside stories, miniatures and models.', '章节标题卡、故事套故事、微缩模型。']] },
    kurosawa: { director: 'Akira Kurosawa', name: ['Monochrome Epic', '黑白史诗'], layout: 'epic', shape: 'wide', texture: 'grain', motion: 'reveal',
      palette: [['#0B0B0B', 'Ink black', '墨黑'], ['#F2F0EA', 'Rice paper', '宣纸白'], ['#7A7A7A', 'Storm grey', '风暴灰'], ['#B8B8B8', 'Mist', '雾'], ['#A3261F', 'Seal red', '印章红']],
      sig: ['Weather does the acting before the actors do: rain, wind and dust move through the frame, and people move with the force of a storm.', '天气比演员先开始表演：雨、风、尘土穿过画面，人物的动作也带着风暴的力量。'],
      lang: [['Composition', '构图', 'Deep staging with groups arranged in strong diagonals.', '纵深调度，人群沿强烈的对角线排布。'], ['Lenses', '镜头', 'Long telephoto lenses that compress distance; several cameras at once.', '长焦镜头压缩距离，常常多机位同时拍摄。'], ['Elements', '元素', 'Torrential rain, wind, fog and mud used as drama.', '倾盆大雨、狂风、浓雾与泥泞，都是戏剧的一部分。'], ['Editing', '剪辑', 'Wipes between scenes and cuts that land on movement.', '场景之间用划变转场，剪辑点落在动作上。']] },
    sofia: { director: 'Sofia Coppola', name: ['Dreamy Minimalism', '梦境极简'], layout: 'book', shape: 'polaroid', texture: 'haze', motion: 'soft',
      palette: [['#F4B9C8', 'Cover pink', '封面粉'], ['#3D6FC4', 'Cobalt page', '钴蓝内页'], ['#D9C9B0', 'Linen', '亚麻'], ['#FFF7F0', 'Overexposed cream', '过曝奶白'], ['#1A1A1A', 'Marker black', '马克笔黑']],
      sig: ['Quiet rooms, soft daylight and people a little lost in beautiful places. Not much happens, and that is the feeling.', '安静的房间、柔和的日光，还有在美丽地方有些迷失的人。没发生什么事，而那正是感受本身。'],
      lang: [['Light', '光线', 'Natural, hazy light; windows and pale interiors.', '自然而朦胧的光，窗户与浅色的室内。'], ['Pace', '节奏', 'Long, still takes of someone alone with their thoughts.', '长时间静止的镜头，一个人独自想着心事。'], ['Music', '音乐', 'Dream pop, post-punk and pop songs against period settings.', '梦幻流行、后朋克与流行歌，放进年代场景里。'], ['Subjects', '题材', 'Girlhood, loneliness, luxury and boredom.', '少女时代、孤独、奢华与无聊。']] },
    miyazaki: { director: 'Hayao Miyazaki', name: ['Sky & Meadow', '天空与草原'], layout: 'sky', shape: 'round', texture: 'watercolour', motion: 'drift',
      palette: [['#3B8FD0', 'Summer sky', '夏日天空'], ['#FFFFFF', 'Cumulus', '积云'], ['#7CB342', 'Meadow', '草原'], ['#F2C14E', 'Afternoon sun', '午后阳光'], ['#D9534F', 'Poppy', '罂粟红']],
      sig: ['Wind across grass, a pause before something flies, food that looks warm. Nature has a mind of its own and young people find their courage in it.', '风吹过草地，飞起之前的片刻停顿，看起来热乎乎的食物。自然有自己的意志，年轻人在其中找到勇气。'],
      lang: [['Drawing', '画面', 'Hand-painted skies, clouds and landscapes in rich detail.', '手绘的天空、云和风景，细节丰富。'], ['Stillness', '留白', 'Quiet moments where nothing happens, so the world can breathe.', '安静的片刻什么也不发生，让世界自己呼吸。'], ['Motion', '运动', 'Flight, wind and weight: hair, grass and cloth always moving.', '飞行、风与重量：头发、草叶和衣料总在动。'], ['Themes', '主题', 'Nature, war and peace, growing up, kindness.', '自然、战争与和平、成长、善意。']] },
    hitchcock: { director: 'Alfred Hitchcock', name: ['Suspense Graphic', '悬疑图形'], layout: 'graphic', shape: 'cut', texture: 'flat', motion: 'spiral',
      palette: [['#D9471E', 'Title orange', '片头橙'], ['#111111', 'Silhouette', '剪影黑'], ['#F5F0E6', 'Paper white', '纸白'], ['#2F3A56', 'Night blue', '夜蓝'], ['#E8C547', 'Warning yellow', '警示黄']],
      sig: ['The audience knows what the characters do not. Suspense is a bomb under the table, and the camera keeps looking where it should not.', '观众知道角色不知道的事。悬念就是桌下的炸弹，而镜头总在看不该看的地方。'],
      lang: [['Point of view', '视点', 'Voyeuristic shots that put you behind a window or a pair of binoculars.', '窥视般的镜头，把你放到窗后或望远镜后面。'], ['Camera', '镜头', 'The dolly zoom, staircases, heights and long tracking shots.', '推轨变焦、楼梯、高处和长距离跟拍。'], ['Design', '设计', 'Bold graphic titles, spirals and strong single colours.', '大胆的图形片头、螺旋和强烈的单色。'], ['Story', '故事', 'Ordinary people, wrong places, and the MacGuffin everyone wants.', '普通人、错的地方，还有人人都想要的"麦高芬"。']] },
    house: { name: ['Auteur Archive', '作者档案'], layout: 'house', shape: 'tall', texture: 'paper', motion: 'reveal',
      palette: [['#F0E8D9', 'Cream', '奶油纸'], ['#171717', 'Black', '深黑'], ['#762E31', 'Burgundy', '暗酒红'], ['#A58C70', 'Vintage brown', '复古棕']] },
  };
  const themeOf = d => Object.keys(THEMES).find(k => THEMES[k].director === d) || 'house';

  // ---- calculation
  function calc(ym, records = store.records()) {
    const R = records.filter(r => month(r.date) === ym && film(r.filmId)), by = {};
    for (const r of R) { const m = film(r.filmId), d = (by[m.director] ??= { director: m.director, recs: [], ids: new Set() }); d.recs.push(r); d.ids.add(m.id); }
    const L = Object.values(by).map(d => ({ director: d.director, n: d.recs.length, films: [...d.ids], saved: [...d.ids].filter(id => store.isSaved(id)).length, fav: d.recs.filter(r => r.favorite).length, avg: d.recs.reduce((s, r) => s + r.rating, 0) / d.recs.length, last: [...d.recs].sort((a, b) => b.date.localeCompare(a.date))[0] }));
    const mx = k => Math.max(1, ...L.map(x => x[k]));
    for (const x of L) x.score = .40 * x.n / mx('n') + .25 * x.saved / mx('n') + .20 * (x.avg - 1) / 4 + .15 * x.fav / mx('n');
    L.sort((a, b) => b.score - a.score || b.n - a.n || a.director.localeCompare(b.director));
    const ok = L.filter(x => x.n >= 2), win = ok.length ? ok.filter(x => ok[0].score - x.score < .005).slice(0, 2) : [];
    return { ym, ranked: L, winners: win, logged: R.length };
  }
  // Months up to now with diary entries, newest first. Past months are frozen in storage the first time they are seen.
  function archive() {
    const now = month(today()), saved = store.sampling ? {} : store.read('dotm', {}) || {}, months = [...new Set(store.records().map(r => month(r.date)))].filter(m => m <= now).sort().reverse();
    let dirty = false; const out = [];
    for (const ym of months) {
      let e = saved[ym];
      if (!e || ym === now) { const c = calc(ym); e = { directors: c.winners.map(w => w.director), at: today() }; if (!store.sampling && (ym !== now || JSON.stringify(saved[ym]?.directors) !== JSON.stringify(e.directors))) { saved[ym] = e; dirty = true; } }
      out.push({ ym, ...e, pick: picks()[ym] || null });
    }
    if (dirty) store.write('dotm', saved);
    return out;
  }
  const picks = () => (store.sampling ? {} : store.read('dotmPick', {}) || {});
  const setPick = (ym, d) => { const p = picks(); if (d) p[ym] = d; else delete p[ym]; store.write('dotmPick', p); };
  // Shelf films by a director, and the next one to see.
  const works = d => MF.movies.filter(m => m.director === d).sort((a, b) => a.year - b.year);
  const nextScreening = d => { const seen = new Set(store.records().map(r => r.filmId)); return works(d).find(m => !seen.has(m.id)) || null; };
  const label = ym => { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1, 1); return { en: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), zh: `${y} 年 ${m} 月`, short: [d.toLocaleDateString('en-US', { month: 'short' }), `${m}月`] }; };

  MF.director = { PEOPLE, THEMES, themeOf, calc, archive, picks, setPick, works, nextScreening, zhName, label, name: d => pick(d, zhName(d)) };
}
