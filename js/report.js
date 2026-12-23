// report.js: The Weekly Review. One newspaper issue per week, counted from the diary. Nothing is invented:
// sections without data are left out, and what you recorded is kept apart from what we infer.
{
  const { $, T, tr, trPick, V, esc, store, film, cover, profile, addDays, monday, today, fmt, weekNo, pick, reels } = MF;
  let week = null, charts = [];
  const INK = '#151515', RED = '#B3261E', GREY = '#8a857a';
  const data = w => { const end = addDays(w, 6), R = store.records().filter(r => r.date >= w && r.date <= end).reverse(); return { R, log: store.moodlog().filter(x => x.date >= w && x.date <= end) }; };
  const HEAD = { Calm: ['A week of quiet rooms', '安静房间的一周'], Melancholic: ['A week of tender hours', '柔软而忧郁的一周'], Dreamy: ['A week half asleep', '半梦半醒的一周'], Energetic: ['A week at full speed', '全速前进的一周'], Tense: ['A week on the edge of the seat', '坐立不安的一周'], Inspirational: ['A week looking up', '抬头向上的一周'] };
  const list = (g, l) => pick(l.map(x => x.toLowerCase()).join(' and '), l.map(x => MF.zhOf(g, x)).join('、'));
  const hatch = (col, alt) => { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.fillStyle = alt || '#ecebe4'; x.fillRect(0, 0, 8, 8); x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.moveTo(-2, 10); x.lineTo(10, -2); x.stroke(); return x.createPattern(c, 'repeat'); };

  function chart(id, labels, sets, o = {}) {
    const el = $(id); if (!el || !window.Chart) return;
    const f = { family: '"Familjen Grotesk","PingFang SC","Microsoft YaHei",sans-serif', size: 13 }, val = o.h ? 'x' : 'y', cat = o.h ? 'y' : 'x';
    charts.push(new Chart(el, { type: 'bar', data: { labels, datasets: sets.map(s => ({ borderWidth: 1.5, borderColor: INK, borderRadius: 0, maxBarThickness: 34, ...s })) },
      options: { indexAxis: o.h ? 'y' : 'x', responsive: true, maintainAspectRatio: false, animation: matchMedia('(prefers-reduced-motion:reduce)').matches ? false : { duration: 700 }, plugins: { legend: { display: sets.length > 1, position: 'top', align: 'start', labels: { color: INK, font: f, boxWidth: 12, boxHeight: 12 } }, tooltip: { backgroundColor: INK, titleFont: f, bodyFont: f, cornerRadius: 0 } },
        scales: { [val]: { beginAtZero: true, suggestedMax: 2, ticks: { precision: 0, color: INK, font: f }, grid: { color: 'rgba(21,21,21,.12)' }, border: { display: false } }, [cat]: { ticks: { color: INK, font: f, autoSkip: false }, grid: { display: false }, border: { color: INK } } } } }));
  }

  function render() {
    charts.forEach(c => c.destroy()); charts = [];
    const now = monday(today()), all = store.records();
    if (!week) { week = now; if (!data(now).R.length && all.length && store.sampling) week = monday(all[0].date); }
    $('#sample-note-w').hidden = !store.sampling;
    const { R, log } = data(week), n = R.length, W = weekNo(week), c = profile.count;
    $('#wk-nav').innerHTML = `<button class="btn small line dark" id="wk-prev" type="button">← ${T('Previous issue', '上一期')}</button><p><strong>${T(`Issue ${W.week}, ${W.year}`, `${W.year} 年第 ${W.week} 期`)}</strong> ${fmt(week, { month: 'short', day: 'numeric' })} – ${fmt(addDays(week, 6), { month: 'short', day: 'numeric', year: 'numeric' })}</p><button class="btn small line dark" id="wk-next" type="button" ${week >= now ? 'disabled' : ''}>${T('Next issue', '下一期')} →</button>${n ? `<button class="btn small" id="wk-print" type="button">${T('Print or save as PDF', '打印 / 存为 PDF')}</button>` : ''}`;
    $('#wk-prev').onclick = () => { week = addDays(week, -7); render(); }; $('#wk-next').onclick = () => { week = addDays(week, 7); render(); }; if ($('#wk-print')) $('#wk-print').onclick = () => print();
    $('#wk-empty').hidden = !!n; $('#mag').hidden = !n;
    $('#issue-line').innerHTML = `${T(`Issue Nº ${W.week}`, `第 ${W.week} 期`)} · ${fmt(week, { month: 'long', day: 'numeric', year: 'numeric' })} · ${T('One copy, printed for you', '仅此一份，为你印刷')}`;
    if (!n) {
      $('#wk-empty-t').innerHTML = week === now ? T('This issue has not gone to press yet', '这一期还没有付印') : T('No issue was printed this week', '这一周没有出刊');
      $('#wk-empty-p').innerHTML = (log.length ? T(`You visited the box office ${log.length} ${log.length === 1 ? 'time' : 'times'} this week, but logged no films. `, `这周你来过售票厅 ${log.length} 次，但还没有观影记录。`) : '') + T('Log a film from this week and the presses start.', '记录一部本周看的电影，印刷机就会开动。');
      $('#wk-sample').hidden = store.sampling || all.length > 0; return;
    }
    const M = R.map(r => film(r.filmId)), gen = c(R, r => r.genres), pace = c(R, r => r.pace), sty = c(R.filter(r => film(r.filmId)?.soundtrack), r => film(r.filmId).soundtrack.style), tem = c(R.filter(r => film(r.filmId)?.soundtrack?.tempo), r => film(r.filmId).soundtrack.tempo);
    const atm = c(R, r => film(r.filmId)?.atmosphere), before = c(R, r => r.moodBefore), after = c(R, r => r.feelings), asked = c(log, x => x.mood);
    const known = M.filter(Boolean), mins = known.reduce((s, m) => s + m.runtime, 0), prev = data(addDays(week, -7)).R.length, avg = (R.reduce((s, r) => s + r.rating, 0) / n).toFixed(1), best = [...R].sort((a, b) => b.rating - a.rating || b.date.localeCompare(a.date))[0], h = HEAD[atm[0]?.[0]] || ['A week at the cinema', '在电影院的一周'];
    const lead = l => l.filter(x => x[1] === l[0]?.[1]).map(x => x[0]).slice(0, 2);
    const days = [...Array(7)].map((_, i) => addDays(week, i)), dn = days.map(d => MF.day(d).toLocaleDateString(pick('en-US', 'zh-CN'), { weekday: 'short' }));
    const missing = R.filter(r => !film(r.filmId)).length;
    // A note from your cinema: only from what was logged, and no pattern from a single film.
    const pairs = R.filter(r => r.moodBefore && r.feelings.length);
    const th = c(known.map(m => ({ m })), r => r.m.themes).slice(0, 2).map(x => x[0]);
    const note = n < 2 ? T('One film is not a pattern. Log another this week and this column will have something to say.', '一部电影还不算规律。这周再记一部，这个专栏就有话可说了。')
      : T(`This week you were drawn to ${list('pace', lead(pace).slice(0, 1))} films${atm.length ? ` with a ${list('atmosphere', lead(atm).slice(0, 1))} atmosphere` : ''}${th.length ? `, and to stories of ${th.join(' and ')}` : ''}. ${{ Slow: 'Perhaps you were looking for a little room to slow down.', Balanced: 'Perhaps you were keeping an even keel.', Fast: 'Perhaps you wanted to keep moving.' }[lead(pace)[0]] || ''}`,
        `这一周，你偏爱${V.pace[lead(pace)[0]] || ''}的电影${atm.length ? `，氛围多半${V.atmosphere[lead(atm)[0]]}` : ''}${th.length ? `，故事里常有${th.map(x => V.themes[x] || x).join('与')}` : ''}。${{ Slow: '也许你想给自己留一点慢下来的空间。', Balanced: '也许你在努力保持平衡。', Fast: '也许你想一直往前走。' }[lead(pace)[0]] || ''}`);
    $('#mag').innerHTML = `
      <section class="n-lead"><div class="n-pic" aria-hidden="true"><img src="assets/collage/figaro.webp" alt=""></div><h2>${T(...h)}</h2>
        <div class="n-num"><b>${String(n).padStart(2, '0')}</b><span>${T(n === 1 ? 'film this week' : 'films this week', '部电影')}</span></div>
        <div class="n-facts"><p><b>${known.length ? `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}` : '–'}</b>${T('in the dark', '在黑暗中')}${missing ? ` <small>${T(`(${missing} ${missing === 1 ? 'film' : 'films'} off the shelf not timed)`, `（${missing} 部非片库电影未计时长）`)}</small>` : ''}</p><p><b>${avg}</b>${T('average rating', '平均评分')}</p><p><b>${prev ? (n === prev ? '=' : (n > prev ? '+' : '−') + Math.abs(n - prev)) : '–'}</b>${T('on last week', '较上周')}</p></div>
        <div class="n-best"><p class="kicker">${T('Film of the week', '本周最佳')}</p>${film(best.filmId) ? `<button class="film" data-film="${best.filmId}" type="button">${cover(film(best.filmId))}</button>` : MF.own(best)}<p class="ti">${T(esc(best.title), esc(best.titleZh || best.title))}</p>${reels(best.rating)}${best.review ? `<p class="quote">“${esc(best.review)}”</p>` : ''}</div>
      </section>
      <section class="n-sec s1"><h3><span>01</span>${T('Your cinema this week', '本周观影')}</h3><div class="ch"><canvas id="c-day" role="img" aria-label="Films per day"></canvas></div>
        <ol class="n-list">${R.map(r => `<li><time>${MF.day(r.date).toLocaleDateString(pick('en-US', 'zh-CN'), { weekday: 'short' })}</time> ${T(esc(r.title), esc(r.titleZh || r.title))} ${reels(r.rating)}</li>`).join('')}</ol></section>
      <section class="n-sec s2"><h3><span>02</span>${T('Your mood journey', '情绪旅程')}</h3>
        ${before.length || after.length ? `<p class="tx">${T(`What you recorded: ${before.length ? `you came in ${list('moods', lead(before))} most often` : ''}${before.length && after.length ? ', and ' : ''}${after.length ? `you left ${list('feelings', lead(after))}` : ''}.`, `你记录的：${before.length ? `看之前最常是${list('moods', lead(before))}` : ''}${before.length && after.length ? '，' : ''}${after.length ? `看完后最常是${list('feelings', lead(after))}` : ''}。`)}</p>
          ${pairs.length ? `<ul class="journey">${pairs.map(r => `<li><span>${tr('moods', r.moodBefore)}</span><i></i><span>${r.feelings.map(f => tr('feelings', f)).join(', ')}</span><em>${T(esc(r.title), esc(r.titleZh || r.title))}</em></li>`).join('')}</ul>` : ''}
          <div class="duo">${before.length ? `<div><h4>${T('Before', '看之前')}</h4><div class="ch s"><canvas id="c-bef" role="img" aria-label="Moods before"></canvas></div></div>` : ''}${after.length ? `<div><h4>${T('After', '看完后')}</h4><div class="ch s"><canvas id="c-aft" role="img" aria-label="Feelings after"></canvas></div></div>` : ''}</div>`
        : `<p class="tx">${T('No moods were recorded this week, so there is no journey to draw. Add them to an entry and they appear here.', '这周没有记录心情，所以画不出情绪变化。在日记里补上，就会出现在这里。')}</p>`}
        ${asked.length ? `<p class="fine">${T('Moods chosen at the box office', '在售票厅选择的心情')}: ${asked.map(([k, v]) => `${tr('moods', k)} ${v}`).join(', ')}</p>` : ''}</section>
      <section class="n-sec s3"><h3><span>03</span>${T('Your film taste', '观影口味')}</h3><div class="ch"><canvas id="c-gen" role="img" aria-label="Genres"></canvas></div>
        <p class="tx">${T('Pace', '节奏')}: ${pace.map(([k, v]) => `<b>${tr('pace', k)}</b> ${v}`).join(' · ')}</p></section>
      ${sty.length ? `<section class="n-sec s4"><h3><span>04</span>${T('Soundtrack of the week', '本周配乐')}</h3><p class="huge">${tr('styles', sty[0][0])}</p>
        <div class="ch s"><canvas id="c-snd" role="img" aria-label="Soundtrack styles"></canvas></div>${tem.length ? `<p class="tx">${T('Tempo', '速度')}: ${tem.map(([k, v]) => `<b>${tr('tempo', k)}</b> ${v}`).join(' · ')}</p>` : ''}
        <p class="fine">${T(`From the soundtrack notes of ${sty.reduce((s, x) => s + x[1], 0)} of this week's films. This describes the films' music, not what you listen to.`, `来自本周 ${sty.reduce((s, x) => s + x[1], 0)} 部电影自身的配乐资料。这是电影的配乐特征，不是你的听歌习惯。`)}</p></section>` : ''}
      <section class="n-sec s5"><h3><span>${sty.length ? '05' : '04'}</span>${T('A note from your cinema', '来自影院的话')}</h3><p class="column">${note}</p>
        ${n >= 2 ? (() => { const p = profile.personality(R, false); return p ? `<p class="ps">${T('This week you watched like', '这一周，你像')} <strong>${T(p.top.name, p.top.zh)}</strong>.</p>` : ''; })() : ''}
        <p class="fine">${T('A reading of film choices for fun, not a mental-health assessment. Watching something sad does not mean you are sad.', '这只是对观影选择的趣味解读，不是心理评估。看悲伤的电影，不代表你悲伤。')}</p></section>`;
    chart('#c-day', dn, [{ data: days.map(d => R.filter(r => r.date === d).length), backgroundColor: hatch(INK) }]);
    chart('#c-gen', gen.slice(0, 6).map(x => trPick('genres', x[0])), [{ data: gen.slice(0, 6).map(x => x[1]), backgroundColor: INK }], { h: 1 });
    if (before.length) chart('#c-bef', before.map(x => trPick('moods', x[0])), [{ data: before.map(x => x[1]), backgroundColor: hatch(INK), maxBarThickness: 18 }], { h: 1 });
    if (after.length) chart('#c-aft', after.map(x => trPick('feelings', x[0])), [{ data: after.map(x => x[1]), backgroundColor: RED, maxBarThickness: 18 }], { h: 1 });
    if (sty.length) chart('#c-snd', sty.map(x => trPick('styles', x[0])), [{ data: sty.map(x => x[1]), backgroundColor: hatch(RED), maxBarThickness: 18 }], { h: 1 });
    const m = $('#mag'); m.classList.remove('press'); void m.offsetWidth; m.classList.add('press');
  }
  MF.report = { render, reset: () => (week = null) };
}
