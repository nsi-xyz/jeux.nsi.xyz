(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M5.5 4H12v6.5"/></svg>';

// La liste des jeux est dans catalogue.json, généré depuis l'API
// projets.nsi.xyz et enrichi localement (aperçu, métriques, citations).
let PROJECTS = [];

/* ---------- son des aperçus ---------- */
const SPK_ON = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8z" fill="currentColor"/><path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.3 5.2a6.8 6.8 0 0 1 0 9.6"/></svg>';
const SPK_OFF = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8z" fill="currentColor"/><path d="m13.5 7.5 5 5M18.5 7.5l-5 5"/></svg>';
// Coupé au départ (les navigateurs l'exigent pour lancer une vidéo toute seule) ; le choix est retenu.
let sound = false;
try { sound = localStorage.getItem('jeux.son') === 'oui'; } catch (e) {}
// Joue une vidéo avec le son si on le veut et si le jeu en a ; sans le son si le navigateur refuse.
function playVideo(v, p, withSound = sound) {
  if (!v) return;
  v.muted = !(withSound && p && p.son);
  v.play().catch(() => { if (!v.muted) { v.muted = true; v.play().catch(() => {}); } });
}
function setSound(on) {
  sound = on;
  try { localStorage.setItem('jeux.son', on ? 'oui' : 'non'); } catch (e) {}
  // ce clic est un geste de l'utilisateur : on peut rallumer le son des vidéos en cours
  const playing = [];
  if (hot && $('video', hot)) playing.push([$('video', hot), PROJECTS[+hot.dataset.i]]);
  if (!viewer.hidden) playing.push([vv, viewing]);
  if (!draw.hidden && draw.classList.contains('revealed')) playing.push([dv, PROJECTS[pick]]);
  for (const [v, p] of playing) { v.muted = !(on && p && p.son); if (v.paused) v.play().catch(() => {}); }
  syncSoundUI();
}
function syncSoundUI() {
  $$('[data-sound]').forEach(b => {
    const scope = b.dataset.sound;
    const p = scope === 'viewer' ? viewing : scope === 'draw' ? PROJECTS[pick] : null;
    b.hidden = scope === 'all' ? !PROJECTS.some(x => x.son) : !(p && p.son);   // pas de bouton tant qu'aucun aperçu n'a de son
    b.setAttribute('aria-pressed', String(sound));
    b.innerHTML = (sound ? SPK_ON : SPK_OFF) + '<span' + (scope === 'all' ? '' : ' class="sr"') + '>' + (sound ? 'Son activé' : 'Son coupé') + '</span>';
    b.title = sound ? 'Couper le son des aperçus' : 'Activer le son des aperçus';
  });
  const note = $('#viewer-note');
  if (note && viewing) note.textContent = !viewing.son ? 'Aperçu vidéo · ce jeu n’a pas de son' : sound ? 'Aperçu vidéo avec le son' : 'Aperçu vidéo · son coupé';
}
document.addEventListener('click', e => { if (e.target.closest('[data-sound]')) setSound(!sound); });

/* sprite 7×7 symétrique tiré du titre : chaque projet sans vignette a quand même son personnage */
function sprite(title) {
  let h = 2166136261;
  for (const c of title) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  let r = '';
  for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    if ((h >>> 24) % 100 < (x === 3 ? 62 : 46)) { r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; if (x < 3) r += `<rect x="${6 - x}" y="${y}" width="1" height="1"/>`; }
  }
  return `<svg viewBox="0 0 7 7" fill="currentColor" aria-hidden="true">${r}</svg>`;
}

const grid = $('#grid'), toastEl = $('#toast');
let query = '', toastT, FLOOR = 42;
const say = m => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400); };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const num = new Intl.NumberFormat('fr-FR');
const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const fmtNum = n => Number.isFinite(Number(n)) ? num.format(Number(n)) : '—';
const fmtBytes = n => {
  const value = Number(n);
  if (!Number.isFinite(value) || value <= 0) return '—';
  return value >= 1e6 ? `${(value / 1e6).toFixed(1).replace('.', ',')} Mo` : `${Math.round(value / 1e3)} ko`;
};
const fmtDate = value => {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : shortDate.format(date);
};
const promptLabel = n => Number(n) < FLOOR ? `moins de ${FLOOR} prompts` : `${fmtNum(n)} prompts`;
const daysLabel = n => `${fmtNum(n)} jour${Number(n) > 1 ? 's' : ''}`;
const statsLine = p => {
  if (!p.metrics) return '';
  return `${promptLabel(p.metrics.prompts)} · ${fmtNum(p.metrics.codeLines)} lignes · ${daysLabel(p.metrics.days)}`;
};

function visible() {
  const q = norm(query);
  return PROJECTS.filter(p => !q || norm([p.title, p.description, ...(p.authors || [])].join(' ')).includes(q));
}
function render() {
  cool();
  if (!PROJECTS.length) {
    $('#sub').textContent = 'La galerie ouvrira dès que les premiers projets seront publiés.';
    grid.innerHTML = '<p class="empty">La galerie se prépare. Les jeux publiés par le professeur apparaîtront ici.</p>';
    return;
  }
  const list = visible();
  $('#sub').textContent = list.length === PROJECTS.length ? (fine ? 'Survole une carte pour voir le jeu tourner, ou tente ta chance.' : 'Touche une vignette pour voir le jeu tourner, ou tente ta chance.') : `${list.length} jeu${list.length > 1 ? 'x' : ''} sur ${PROJECTS.length}.`;
  if (!list.length) { grid.innerHTML = '<p class="empty">Aucun jeu ne correspond. Essaie un autre mot-clé.</p>'; return; }
  grid.innerHTML = list.map((p, k) => {
    const i = PROJECTS.indexOf(p);
    const cover = p.preview
      ? `<button class="card__cover card__cover--vid" type="button" aria-label="Agrandir l’aperçu de ${esc(p.title)}"><video muted loop playsinline preload="none" tabindex="-1" poster="${esc(p.poster)}" src="${esc(p.preview)}"></video><span class="card__badge" aria-hidden="true"><b>▶</b>Aperçu${p.son ? `<i class="card__spk">${SPK_ON}</i>` : ''}</span><i class="card__bar" aria-hidden="true"></i></button>`
      : `<div class="card__cover">${sprite(p.title)}</div>`;
    const meta = [Array.isArray(p.authors) ? p.authors.join(', ') : '', p.classCode, p.year].filter(Boolean).join(' · ');
    const stats = [];
    if (p.metrics) {
      stats.push(`<span><b>${esc(promptLabel(p.metrics.prompts))}</b></span>`);
      stats.push(`<span><b>${fmtNum(p.metrics.codeLines)}</b> lignes</span>`);
    }
    return `<article class="card rv" data-i="${i}" style="--d:${Math.min(k, 8) + 2}"><div class="card__in">${cover}
      <div class="card__body"><h3 class="card__title"><span>${esc(p.title)}</span></h3><p class="card__desc">${esc(p.description)}</p>${stats.length ? `<p class="card__stats">${stats.join('<span class="card__dot" aria-hidden="true">·</span>')}</p>` : ''}${meta ? `<p class="card__meta">${esc(meta)}</p>` : ''}</div>
      <div class="card__act"><a class="btn btn--main btn--sm" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><span class="btn__bg"></span>Jouer<span class="sr"> à ${esc(p.title)}</span><span class="btn__ic" aria-hidden="true">${ARROW}${ARROW}</span></a><span class="card__host">${esc(p.local ? 'jeux.nsi.xyz' : host(p.url))}</span></div></div></article>`;
  }).join('');
}

/* ---------- carte mise en avant : survol, focus ou tirage ---------- */
let hot = null, raf = 0, lockUntil = 0;
function track() {
  if (!hot) { raf = 0; return; }
  const v = $('video', hot);
  if (v && v.duration) hot.style.setProperty('--p', (v.currentTime / v.duration).toFixed(4));
  raf = requestAnimationFrame(track);
}
function heat(card) {
  if (hot === card) return;
  cool(); hot = card;
  grid.classList.add('has-hot'); card.classList.add('is-hot');
  const v = $('video', card);
  if (v && !reduce) { try { v.currentTime = 0; } catch (e) {} playVideo(v, PROJECTS[+card.dataset.i]); }
  if (!raf) raf = requestAnimationFrame(track);
}
function cool() {
  if (!hot) return;
  const v = $('video', hot); if (v) v.pause();
  hot.classList.remove('is-hot', 'is-picked'); hot.style.removeProperty('--p');
  hot = null; grid.classList.remove('has-hot');
}
if (fine) {
  grid.addEventListener('pointerover', e => { if (Date.now() < lockUntil) return; const c = e.target.closest('.card'); if (c) heat(c); });
  grid.addEventListener('pointerout', e => { if (Date.now() < lockUntil) return; const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.card') : null; if (!to || !grid.contains(to)) cool(); });
}
grid.addEventListener('focusin', e => { const c = e.target.closest('.card'); if (c && e.target.matches(':focus-visible')) heat(c); });
grid.addEventListener('focusout', e => { if (!grid.contains(e.relatedTarget)) cool(); });

// bulle qui suit le curseur au-dessus des aperçus.
// On teste la zone de la vignette sur la carte immobile (pas sur la vignette qui se soulève),
// le suivi est lissé selon le temps écoulé, et la bulle ne disparaît qu'après un court délai.
const bubble = $('#bubble');
let bx = 0, by = 0, tx = 0, ty = 0, braf = 0, last = 0, shown = false, hideT = 0, offAt = 0;
const place = () => { bubble.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`; };
function follow(t) {
  const dt = Math.min(64, t - (last || t)); last = t;
  const k = 1 - Math.pow(.68, dt / 16.7);
  bx += (tx - bx) * k; by += (ty - by) * k; place();
  if (shown || Math.abs(tx - bx) + Math.abs(ty - by) > .5) braf = requestAnimationFrame(follow); else { braf = 0; last = 0; }
}
function overCover(e) {
  const card = e.target.closest ? e.target.closest('.card') : null;
  if (!card || !grid.contains(card)) return false;
  const cov = $('.card__cover--vid', card); if (!cov) return false;
  const top = card.getBoundingClientRect().top + cov.offsetTop;
  return e.clientY >= top && e.clientY <= top + cov.offsetHeight;
}
function showBubble(e) {
  tx = Math.min(e.clientX + 10, innerWidth - bubble.offsetWidth - 8);
  ty = Math.min(e.clientY + 12, innerHeight - bubble.offsetHeight - 8);
  clearTimeout(hideT);
  if (!shown) {
    shown = true;
    if (Date.now() - offAt > 250) { bx = tx; by = ty; place(); }
    bubble.classList.add('on');
  }
  if (!braf) braf = requestAnimationFrame(follow);
}
function hideBubble(now) {
  clearTimeout(hideT);
  const off = () => { if (!shown) return; shown = false; offAt = Date.now(); bubble.classList.remove('on'); };
  if (now) off(); else hideT = setTimeout(off, 90);
}
if (fine) {
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if ($('#viewer').hidden && $('#draw').hidden && overCover(e)) showBubble(e); else hideBubble();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => hideBubble(true));
  addEventListener('scroll', () => hideBubble(true), { passive: true });
}

/* ---------- fenêtres ---------- */
let lastFocus = null;
function openModal(m) { lastFocus = document.activeElement; m.hidden = false; void m.offsetWidth; m.classList.add('on'); $('[data-close]', m).focus({ preventScroll: true }); }
function closeModal(m, back = true) {
  if (m.hidden) return;
  m.classList.remove('on'); $$('video', m).forEach(v => v.pause());
  setTimeout(() => { m.hidden = true; }, 300);
  if (back && lastFocus) lastFocus.focus({ preventScroll: true });
}
$$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(m); }));
addEventListener('keydown', e => {
  if (e.key === 'Escape') { $$('.modal').forEach(m => closeModal(m)); return; }
  if (e.key !== 'Tab') return;
  const modal = $('.modal.on');
  if (!modal) return;
  const focusable = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
    .filter(el => el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

// aperçu en grand : un appui suffit, donc la lecture marche aussi sur téléphone
const viewer = $('#viewer'), vv = $('#viewer-video');
let viewing = null;
function viewerStats(p) {
  const box = $('#viewer-stats'), journal = $('#viewer-journal'), quotes = $('#viewer-quotes');
  const rows = [];
  if (p.metrics) {
    rows.push(['Prompts', promptLabel(p.metrics.prompts)]);
    rows.push(['Jours de travail', daysLabel(p.metrics.days)]);
    if (p.metrics.first && p.metrics.last) rows.push(['Période', `${fmtDate(p.metrics.first)} → ${fmtDate(p.metrics.last)}`]);
    rows.push(['Lignes de code', fmtNum(p.metrics.codeLines)]);
    rows.push(['Poids du code', fmtBytes(p.metrics.codeBytes)]);
    rows.push(['Poids du jeu', fmtBytes(p.metrics.gameBytes)]);
  }
  box.innerHTML = rows.map(([label, value]) => `<div class="viewer__stat"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');
  box.hidden = !rows.length;

  const list = Array.isArray(p.citations) ? p.citations.filter(q => q && q.text) : [];
  journal.hidden = !list.length;
  quotes.innerHTML = list.map(q => `<blockquote class="viewer__quote"><p>« ${esc(q.text)} »</p>${q.date ? `<cite>Journal, ${esc(fmtDate(q.date))}</cite>` : ''}</blockquote>`).join('');
  $('#viewer-more').hidden = !rows.length && !list.length;
}
function openViewer(p) {
  hideBubble(true); cool();
  viewing = p; syncSoundUI();
  vv.poster = p.poster; vv.src = p.preview; playVideo(vv, p);
  $('#viewer-title').textContent = p.title;
  const meta = [Array.isArray(p.authors) ? p.authors.join(', ') : '', p.classCode, p.year].filter(Boolean).join(' · ');
  $('#viewer-meta').textContent = meta;
  $('#viewer-go').href = p.url;
  viewerStats(p);
  openModal(viewer);
}
grid.addEventListener('click', e => { const c = e.target.closest('.card__cover--vid'); if (c) openViewer(PROJECTS[+c.closest('.card').dataset.i]); });

/* ---------- jeu au hasard ---------- */
const draw = $('#draw'), reel = $('#reel'), list = $('#reel-list'), dv = $('#draw-video');
let pick = -1, spin = [];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function startDraw() {
  if (!PROJECTS.length) { say('Aucun jeu publié pour l’instant.'); return; }
  const pool = PROJECTS.map((_, i) => i).filter(i => PROJECTS[i].preview);
  if (!pool.length) { say('Aucun aperçu disponible pour l’instant.'); return; }
  let i; do { i = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && i === pick);
  pick = i; const p = PROJECTS[i];
  // la vidéo démarre tout de suite, pendant le clic : le téléphone accepte alors de la lire
  dv.poster = p.poster; dv.src = p.preview; playVideo(dv, p, false); syncSoundUI();
  $('#draw-desc').textContent = p.description; $('#draw-go').href = p.url;
  $('#draw-stats').textContent = statsLine(p);
  const others = shuffle(PROJECTS.filter((_, k) => k !== i)).map(x => x.title);
  const seq = [...others, ...shuffle(others).slice(0, 10), p.title];
  list.innerHTML = seq.map(t => `<span>${esc(t)}</span>`).join('');
  draw.classList.remove('revealed'); $('#draw-status').textContent = 'Les dés roulent…';
  if (draw.hidden) openModal(draw);
  spin.forEach(a => a.cancel());
  const end = -(seq.length - 1) * list.firstElementChild.offsetHeight;
  if (reduce) { list.style.transform = `translateY(${end}px)`; reveal(p); return; }
  const opts = { duration: 2400, easing: 'cubic-bezier(.12,.72,.16,1)', fill: 'forwards' };
  spin = [list.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${end}px)` }], opts),
          list.animate([{ filter: 'blur(2.5px)' }, { filter: 'blur(2.5px)', offset: .55 }, { filter: 'blur(0)' }], opts)];
  spin[0].onfinish = () => reveal(p);
}
function reveal(p) {
  try { dv.currentTime = 0; } catch (e) {}
  playVideo(dv, p);
  draw.classList.add('revealed');
  $('#draw-status').textContent = p.title + ', à toi de jouer !';
  confetti();
}
function confetti() {
  if (reduce) return;
  const r = reel.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, spread = Math.min(1, innerWidth / 900);
  const cols = ['#6cdbc4', '#ffd2bd', '#c7ccff', '#30343b', '#3fb49c', '#ffe08a'];
  for (let k = 0; k < 40; k++) {
    const s = document.createElement('i'); s.className = 'bit';
    s.style.left = cx + 'px'; s.style.top = cy + 'px'; s.style.background = cols[k % cols.length];
    document.body.append(s);
    const a = Math.random() * Math.PI * 2, d = 110 + Math.random() * 190;
    const x = Math.cos(a) * d * 1.3 * spread, y = Math.sin(a) * d * .6 - 50;
    s.animate([
      { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${x * .7}px), calc(-50% + ${y}px)) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y + 160}px)) rotate(${Math.random() * 720}deg)`, opacity: 0 }
    ], { duration: 1300 + Math.random() * 600, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove();
  }
}
function spotlight(i) {
  let card = $(`.card[data-i="${i}"]`, grid);
  if (!card) { query = ''; $('#search').value = ''; render(); card = $(`.card[data-i="${i}"]`, grid); }
  if (!card) return;
  card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  lockUntil = Date.now() + 6000;
  heat(card); card.classList.add('is-picked');
  clearTimeout(spotlight.t); spotlight.t = setTimeout(() => { lockUntil = 0; if (hot === card) cool(); }, 6000);
}
document.addEventListener('click', e => { if (e.target.closest('[data-random]')) startDraw(); });
$('#draw-again').addEventListener('click', startDraw);
$('#draw-show').addEventListener('click', () => { closeModal(draw, false); spotlight(pick); });

$('#search').addEventListener('input', e => { query = e.target.value.trim(); render(); });
syncSoundUI();
async function load() {
  try {
    const r = await fetch('catalogue.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    FLOOR = Number(data.promptFloor) || FLOOR;
    if (data.mode === 'local') say('Prévisualisation locale — catalogue non publié');
    PROJECTS = (data.projects || []).filter(p => p && p.title && p.url);
  } catch (e) {
    grid.innerHTML = '<p class="empty">La liste des jeux n’a pas pu être chargée. Recharge la page dans un instant.</p>';
    return;
  }
  $('#count').textContent = PROJECTS.length;
  $('#fact-count').textContent = PROJECTS.length
    ? PROJECTS.length + (PROJECTS.length > 1 ? ' jeux publiés' : ' jeu publié')
    : 'Aucun jeu publié pour l’instant';
  $$('[data-random]').forEach(b => { b.disabled = !PROJECTS.length; });
  render(); syncSoundUI();
}
requestAnimationFrame(() => document.body.classList.add('ready'));
load();
})();
