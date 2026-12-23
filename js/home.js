// home.js: the cover of this week's issue. Tonight's selection, Editor's choice, For You, and the contents page.
{
  const { $, $$, T, tr, esc, store, engine, cover, meta, fmt, today, weekNo, pick } = MF;
  const A = n => `assets/collage/${n}.webp`;
  const LANES = [['From the vault', '片库珍藏'], ['A lesser-known gem', '冷门佳作'], ['Drawn by hand', '手绘的世界'], ['A love story', '一段爱情'], ['Somewhere else entirely', '去往别处'], ['This decade', '这十年']];
  function render() {
    const { film: m, night } = engine.daily(), W = weekNo(today()), ed = engine.editors();
    const dm = MF.director.archive().find(x => x.ym === MF.month(today())), dd = dm?.pick || dm?.directors?.[0], R = store.records();
    $('#home-root').innerHTML = `
    <section class="cover" aria-label="This week's cover">
      <div class="sky" aria-hidden="true"></div>
      <div class="ly fan-w" style="--px:14px" aria-hidden="true"><img class="fan" src="${A('fan')}" alt=""></div>
      <img class="ly strip" src="${A('strip')}" alt="" style="--px:-20px" aria-hidden="true">
      <h1 aria-label="MOODFLIX">${'MOODFLIX'.split('').map((c, i) => `<img src="${A('l' + i)}" alt="" style="--i:${i}" class="lt lt${i}">`).join('')}</h1>
      <img class="ly sw sw3" src="${A('swan3')}" alt="" style="--px:44px"><img class="ly sw sw1" src="${A('swan1')}" alt="" style="--px:30px"><img class="ly sw sw4" src="${A('swan4')}" alt="" style="--px:22px">
      <img class="ly loge" src="${A('loge')}" alt="" style="--px:-26px">
      <img class="ly goldf" src="${A('gold')}" alt="" style="--px:60px">
      <img class="ly rosef" src="${A('rose')}" alt="" style="--px:-48px">
      <p class="tagline"><span>A film for every</span> <span>version of you.</span></p>
      <button class="ly now film" data-film="${m.id}" type="button" style="--px:36px"><i class="tp"></i>${cover(m)}<span class="now-t"><small>${T("Tonight's selection", '今日放映')} · ${fmt(today(), { month: 'short', day: 'numeric' })}</small><b>${T(esc(m.title), esc(m.titleZh))}</b><em>${T(night.en, night.zh)}</em></span></button>
      <a class="enter-btn" href="#discover"><span>${T('Enter the cinema', '走进电影院')}</span><i aria-hidden="true">→</i></a>
      <ul class="lines">
        <li><a href="#my-cinema"><small>${T('Director of the Month', '本月最爱导演')}</small><b>${dd ? T(esc(dd), esc(MF.director.zhName(dd))) : T('Still waiting to be discovered', '还在等待被发现')}</b></a></li>
        <li><a href="#weekly-report"><small>${T('Your week in film', '你这一周的电影')}</small><b>${T(`${R.filter(r => r.date >= MF.monday(today())).length} films so far`, `本周已看 ${R.filter(r => r.date >= MF.monday(today())).length} 部`)}</b></a></li>
        <li><a href="#tonight" data-jump="tonight"><small>Vol. 2 · Nº ${String(W.week).padStart(2, '0')}</small><b>${T('Read this issue', '翻开这一期')} ↓</b></a></li>
      </ul>
    </section>

    <section class="spread" id="tonight" aria-labelledby="h-tonight" data-rev>
      <header class="sec-h"><span>01</span><h2 id="h-tonight">${T("Tonight's selection", '今日放映')}</h2><p>${T('Daily film pick: the same film for everyone today', '每日一片：今天所有人看到的都是同一部')}</p></header>
      <div class="spread-in">
        <div class="pin"><i class="tp"></i><i class="tp b"></i><button class="film big" data-film="${m.id}" type="button">${cover(m)}</button><img class="pin-a" src="${A('butterfly')}" alt=""></div>
        <div class="tx">
          <p class="night">${T(night.en, night.zh)} · ${fmt(today(), { month: 'long', day: 'numeric' })}</p>
          <h3>${esc(m.title)}</h3><p class="zh-t">${esc(m.titleZh)}${m.originalTitle !== m.title && m.originalTitle !== m.titleZh ? ' · ' + esc(m.originalTitle) : ''}</p>
          <p class="meta">${meta(m)}</p>
          <p class="syn drop">${T(esc(m.synopsis), esc(m.synopsisZh))}</p>
          <p class="why"><strong>${T('Why today?', '为什么是今天？')}</strong> ${T(night.why[0], night.why[1])} ${T(`At heart it is ${m.moods.map(x => x.toLowerCase()).join(' and ')}, with a ${m.pace.toLowerCase()} pace.`, `它的底色是${m.moods.map(x => MF.V.filmMoods[x]).join('、')}，${MF.V.pace[m.pace]}。`)}</p>
          <div class="row">${MF.saveBtn(m.id, 'btn red')}<button class="btn line dark" data-similar="${m.id}" type="button">${T('Find similar films', '找相似的电影')}</button><button class="btn line dark" data-log="${m.id}" type="button">${T('Log it in my diary', '记进日记')}</button></div>
        </div>
      </div>
    </section>

    <section class="editors" aria-labelledby="h-ed">
      <header class="sec-h"><span>02</span><h2 id="h-ed">${T("Editor's choice", '编辑精选')}</h2><p>${T('Six films for this week, one from each corner of the shelf', '本周六部，每个角落挑一部')}</p></header>
      <ol class="ed-grid">${ed.map((x, i) => `<li data-rev style="--d:${i * 70}ms"><button class="film" data-film="${x.id}" type="button">${cover(x)}</button><p class="no">${String(i + 1).padStart(2, '0')} · ${T(...LANES[i])}</p><h3>${T(esc(x.title), esc(x.titleZh))}</h3><p class="meta">${x.year} · ${T(esc(x.director), esc(MF.director.zhName(x.director)))}</p></li>`).join('')}</ol>
    </section>
    ${forYou()}
    <section class="contents" aria-labelledby="h-in" data-rev>
      <header class="sec-h"><span>${engine.forYou(1).length ? '04' : '03'}</span><h2 id="h-in">${T('Discover your cinema', '发现你的电影院')}</h2><p>${T('In this issue', '本期目录')}</p></header>
      <ol class="toc">
        <li class="toc-bar"><a href="#discover"><span class="pic" aria-hidden="true"><img src="${A('bar')}" alt="" loading="lazy"></span><i>02</i><b>${T('The Box Office', '售票厅')}</b><span>${T('Seven questions for tonight, three tickets.', '为今晚回答七个问题，换三张票。')}</span></a></li>
        <li class="toc-room"><a href="#my-cinema"><span class="pic" aria-hidden="true"><img src="${A('gold')}" alt="" loading="lazy"></span><i>03</i><b>${T('The Private Archive', '私人档案馆')}</b><span>${dd ? T(`This month: ${esc(dd)}.`, `本月：${esc(MF.director.zhName(dd))}。`) : T('Your director of the month, your film personality.', '本月最爱导演与你的电影人格。')}</span></a></li>
        <li class="toc-diary"><a href="#my-diary"><span class="pic" aria-hidden="true"><img src="${A('vermeer')}" alt="" loading="lazy"></span><i>04</i><b>${T('The Film Journal', '观影手账')}</b><span>${R.length ? T(`${R.length} entries so far.`, `已有 ${R.length} 条记录。`) : T('The first page is still empty.', '第一页还是空白的。')}</span></a></li>
        <li class="toc-week"><a href="#weekly-report"><span class="pic" aria-hidden="true"><img src="${A('figaro')}" alt="" loading="lazy"></span><i>05</i><b>${T('The Weekly Review', '电影周刊')}</b><span>${T('Every week becomes an issue of your own film paper.', '每一周都是一期属于你的电影报。')}</span></a></li>
      </ol>
    </section>`;
    reveal($('#home-root'));
  }
  function forYou() {
    const f = engine.forYou(3); if (!f.length) return '';
    return `<section class="foryou" aria-labelledby="h-fy"><header class="sec-h"><span>03</span><h2 id="h-fy">${T('For you', '为你推荐')}</h2><p>${T('Chosen from your diary and saved films', '根据你的日记和收藏挑选')}</p></header>
      <div class="fy-grid">${f.map(x => `<article data-rev><button class="film" data-film="${x.film.id}" type="button">${cover(x.film)}</button><div><h3>${T(esc(x.film.title), esc(x.film.titleZh))}</h3><p class="meta">${meta(x.film)}</p><p>${x.because ? T(`Because you liked <em>${esc(x.because.title)}</em>.`, `因为你喜欢《${esc(x.because.titleZh)}》。`) : ''} ${T(esc(x.film.synopsis), esc(x.film.synopsisZh))}</p>${MF.saveBtn(x.film.id)}</div></article>`).join('')}</div></section>`;
  }
  // Pages turn in as they scroll into view.
  let io;
  function reveal(root) {
    const els = $$('[data-rev]', root);
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion:reduce)').matches) return els.forEach(e => e.classList.add('in'));
    io?.disconnect(); io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
    els.forEach(e => io.observe(e));
  }
  // A little parallax on the cover.
  addEventListener('pointermove', e => { const c = document.querySelector('#p-home:not([hidden]) .cover'); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); c.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
  MF.home = { render, reveal };
}
