// covers.js: the real release poster for every film (assets/posters), with one consistent
// fallback card if an image is missing or fails to load. Also small shared bits: rating reels, meta line, toast.
{
  const { esc, T } = MF;
  // Fallback: a typeset index card in the house style, never an invented poster.
  const card = m => `<span class="pcard"><small>${m.year || ''}</small><b>${esc(m.title)}</b>${m.titleZh && m.titleZh !== m.title ? `<i>${esc(m.titleZh)}</i>` : ''}<em>${esc(m.director || '')}</em></span>`;
  const cover = (m, cls = '') => m ? `<span class="poster ${m.posterNote === 'landscape' ? 'wide' : ''} ${cls}" data-cover="${m.id}">${m.poster ? `<img src="${m.poster}" alt="${esc(m.title)} (${m.year}) poster" loading="lazy" decoding="async" draggable="false" onerror="this.parentNode.classList.add('nofile');this.remove()">` : ''}${card(m)}</span>` : '';
  // A custom (not on the shelf) film only ever gets the card.
  const own = r => `<span class="poster nofile">${card({ title: r.title, titleZh: r.titleZh, year: r.year, director: '' })}</span>`;
  const button = (m, extra = '') => `<button class="film" data-film="${m.id}" type="button">${cover(m)}<span class="cap"><strong>${T(esc(m.title), esc(m.titleZh))}</strong><span>${m.year}${extra}</span></span></button>`;
  const reels = n => `<span class="reels-view" role="img" aria-label="${n} / 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const meta = m => `${m.year} · ${esc(m.director)} · ${T(m.runtime + ' min', m.runtime + ' 分钟')}`;
  const titles = m => `${T(esc(m.title), esc(m.titleZh))}${m.originalTitle && m.originalTitle !== m.title && m.originalTitle !== m.titleZh ? ` <span class="orig">${esc(m.originalTitle)}</span>` : ''}`;
  // The film's own soundtrack notes. Returns '' when there are none, so the whole block disappears.
  const sound = m => !m?.soundtrack?.style ? '' : `<p class="snd"><span>${T('Soundtrack notes', '配乐资料')}</span> ${MF.tr('styles', m.soundtrack.style)}${m.soundtrack.tempo ? ` · ${T(m.soundtrack.tempo.toLowerCase() + ' tempo', MF.V.tempo[m.soundtrack.tempo] + '速')}` : ''}</p>`;
  let timer;
  function toast(html, undo) {
    const t = MF.$('#toast'); t.innerHTML = `<span>${html}</span>${undo ? `<button type="button">${T('Undo', '撤销')}</button>` : ''}`; t.hidden = false;
    if (undo) MF.$('button', t).onclick = () => { undo(); t.hidden = true; };
    clearTimeout(timer); timer = setTimeout(() => (t.hidden = true), undo ? 8000 : 3500);
  }
  const saveBtn = (id, cls = 'btn small') => `<button class="${cls}" data-save="${id}" type="button">${MF.store.isSaved(id) ? T('Saved', '已收藏') : T('Save film', '收藏')}</button>`;
  Object.assign(MF, { cover, own, filmButton: button, reels, meta, titles, sound, toast, saveBtn });
}
