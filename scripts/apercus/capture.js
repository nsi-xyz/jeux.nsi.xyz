// Enregistre les images (450 par défaut, soit 15 s ; les scénarios de la galerie visent 21 ou 42 s)
// et le son d'un aperçu, pour un jeu servi en local.
// usage : node capture.js <id> <dossier racine du jeu> <dossier de sortie> [scénario.js]
// Images dans <sortie>/<id>/, son dans <sortie>/<id>.wav. Réglages : voir scripts/apercus/README.md.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [slug, root, outBase, scenarioFile] = process.argv.slice(2);
const N = +(process.env.FRAMES || 450), AVOID = process.env.AVOID ? new RegExp(process.env.AVOID, 'i') : null;
const MODE = process.env.MODE || 'clock', PRE = +(process.env.PRE || 0), ENTRY = process.env.ENTRY || '';
const { execFileSync } = require('child_process');
const RETRY = process.env.RETRY || '';
const SOUND = process.env.SOUND !== '0', LS = process.env.LS || '', CSS = process.env.CSS || '';
function writeWav(file, rate, b64) { // PCM 16 bits stéréo
  const data = Buffer.from(b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
const out = path.join(outBase, slug); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (f.endsWith('.jpg')) fs.unlinkSync(path.join(out, f));
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', glb: 'model/gltf-binary', gltf: 'model/gltf+json', wasm: 'application/wasm', webmanifest: 'application/manifest+json', txt: 'text/plain', bin: 'application/octet-stream', mp4: 'video/mp4', webm: 'video/webm' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(path.resolve(root))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, data) => { if (e) { res.writeHead(404); return res.end('404'); } res.writeHead(200, { 'Content-Type': MIME[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream' }); res.end(data); });
});
const START = /^(▶\s*)?(jouer|commencer|start|play|nouvelle partie|nouvelle campagne|lancer|démarrer|demarrer|c'est parti|c’est parti|entrer|partie rapide|solo|un joueur|1 joueur|mode solo|jouer seul|facile|normal|suivant|continuer|passer|ok|go|commencer la partie|lancer la partie|jouer maintenant|commencer le mandat|new game|démarrer la partie|combattre|en avant|prêt|pret|valider|confirmer|accepter|j'ai compris|compris|fermer)\b/i;

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const b = await chromium.launch({ args: [...(process.env.GL === '0' ? [] : process.env.GL === 'vulkan' ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']), '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, ...(MODE === 'real' ? { recordVideo: { dir: out, size: { width: 1280, height: 720 } } } : {}) });
  const T0 = Date.now();
  if (SOUND) await ctx.addInitScript({ path: path.join(__dirname, 'audiohook.js') });
  if (LS) await ctx.addInitScript((ls) => { try { for (const kv of ls.split(';')) { const i = kv.indexOf('='); if (i > 0) localStorage.setItem(kv.slice(0, i), kv.slice(i + 1)); } } catch (e) {} }, LS);
  if (MODE === 'raf') await ctx.addInitScript(() => {
    const realRAF = window.requestAnimationFrame.bind(window), realNow = performance.now.bind(performance);
    let frozen = false, virt = 0, queue = [];
    performance.now = () => frozen ? virt : realNow();
    window.requestAnimationFrame = cb => { if (!frozen) return realRAF(cb); queue.push(cb); return queue.length; };
    window.__freeze = () => { virt = realNow(); frozen = true; };
    window.__step = ms => { virt += ms; const q = queue; queue = []; q.forEach(cb => { try { cb(virt); } catch (e) { console.error(e); } }); };
  });
  // NOLOOK=1 : la souris ne fait plus tourner la caméra ; NOLOOK=y : elle tourne à l'horizontale seulement
  if (process.env.NOLOOK) await ctx.addInitScript((axes) => {
    for (const proto of [MouseEvent.prototype, window.PointerEvent ? PointerEvent.prototype : null]) if (proto) for (const k of axes) { try { Object.defineProperty(proto, k, { get: () => 0, configurable: true }); } catch (e) {} }
  }, process.env.NOLOOK === 'y' ? ['movementY'] : ['movementX', 'movementY']);
  const p = await ctx.newPage(); p.setDefaultTimeout(60000);
  const failed = new Set(), errs = [];
  p.on('requestfailed', r => { try { const h = new URL(r.url()).host; if (!h.startsWith('127.0.0.1')) failed.add(h); else errs.push('404? ' + r.url().slice(0, 90)); } catch {} });
  p.on('pageerror', e => errs.push(String(e).slice(0, 140))); p.on('dialog', d => d.accept().catch(() => {}));
  if (MODE === 'clock') await p.clock.install();
  await p.goto(`http://127.0.0.1:${port}/${ENTRY}`, { waitUntil: 'load' }).catch(e => errs.push('goto ' + e.message.slice(0, 80)));
  await p.waitForTimeout(3500);
  if (CSS) await p.addStyleTag({ content: CSS }).catch(() => {});
  if (MODE === 'clock') await p.clock.pauseAt(await p.evaluate(() => Date.now() + 3000));
  if (MODE === 'raf') await p.evaluate(() => window.__freeze());
  const son = (fn, arg) => SOUND ? p.evaluate(fn, arg).catch(() => null) : null;
  if (MODE === 'clock' || MODE === 'raf') await son(() => window.__son && window.__son.freeze());
  let audioFrom = null;
  let startOffset = (Date.now() - T0) / 1000;
  let n = 0; const pad = k => String(k).padStart(4, '0');
  let skip = PRE;
  const tick = async () => { if (MODE === 'clock') await p.clock.runFor(1000 / 30); else if (MODE === 'raf') await p.evaluate(() => window.__step(1000 / 30)); else if (MODE === 'real') await p.waitForTimeout(33); if (MODE === 'clock' || MODE === 'raf') await son(() => window.__son && window.__son.step()); };
  const shots = []; let tShot0 = 0;
  const frameShot = async (k) => { // temps réel : on photographie aussi vite que possible, puis on recale à 30 i/s
    if (skip > 0) { await p.waitForTimeout(Math.min(k, skip) * 33); skip -= Math.min(k, skip); return; }
    if (!tShot0) { audioFrom = await son(() => window.__son ? window.__son.now() : null); tShot0 = Date.now(); }
    const target = Math.min(N, n + k);
    do { const f = `${out}/raw-${shots.length}.jpeg`; const t = Date.now() - tShot0; await p.screenshot({ path: f, type: 'jpeg', quality: 90 }); shots.push({ t, f }); } while ((Date.now() - tShot0) * 30 / 1000 < target);
    n = target;
  };
  const frame = async (k = 1) => { if (MODE === 'shot') return frameShot(k); for (let i = 0; i < k && n < N; i++) {
    await tick();
    if (skip === 0 && n === 0 && audioFrom === null) { const t = await son(() => window.__son ? window.__son.now() : null); audioFrom = t === null ? null : Math.max(0, t - 1 / 30); }
    if (skip > 0) { skip--; if (skip === 0) startOffset = (Date.now() - T0) / 1000; continue; }
    if (MODE === 'real') n++; else await p.screenshot({ path: `${out}/${pad(n++)}.jpg`, type: 'jpeg', quality: 90 });
  } };
  // cherche un bouton « démarrer » visible et renvoie son centre
  const findStart = (seen) => p.evaluate(([src, seen, avoid]) => {
    const re = new RegExp(src, 'i'); const els = [...document.querySelectorAll('button, a, [role=button], input[type=button], input[type=submit], .btn, .button, .bouton, [onclick]')];
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 8 || r.height < 8 || s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.2 || e.disabled) return null; const cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return null; const top = document.elementFromPoint(cx, cy); return top && (e.contains(top) || top.contains(e)) ? { x: cx, y: cy } : null; };
    for (const e of els) { const t = (e.innerText || e.value || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '); if (!t || t.length > 40 || !re.test(t) || seen.includes(t) || (avoid && new RegExp(avoid, 'i').test(t))) continue; const c = vis(e); if (c) return { ...c, t }; }
    return null;
  }, [START.source, seen, AVOID ? AVOID.source : null]);
  const log = [];
  const ctl = { p, frame, findStart, log, get n() { return n; } };
  const clickText = (src) => p.evaluate((src) => {
    const re = new RegExp(src, 'i'); let best = null;
    for (const e of document.querySelectorAll('button, a, label, li, div, span, p, h2, h3, td, [role=button], input[type=button]')) {
      const t = (e.innerText || e.value || '').trim().replace(/\s+/g, ' '); if (!t || t.length > 60 || !re.test(t)) continue;
      const r = e.getBoundingClientRect(), st = getComputedStyle(e); if (r.width < 6 || r.height < 6 || st.visibility === 'hidden' || st.display === 'none') continue;
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
      const top = document.elementFromPoint(cx, cy); if (!top || !(e.contains(top) || top.contains(e))) continue;
      const area = r.width * r.height; if (!best || area < best.area) best = { x: cx, y: cy, area, t };
    }
    return best;
  }, src);
  // RETRY : après une défaite, clique le bouton qui relance (autant de fois que nécessaire) et note l'image
  const retry = async () => {
    if (!RETRY) return false; const c = await clickText(RETRY); if (!c) return false;
    log.push(`reprise « ${c.t} » à l'image ${n}`); await p.mouse.click(c.x, c.y); await frame(10); await p.mouse.click(640, 380); await frame(2); return true;
  };
  ctl.retry = retry;
  const STEPS = (process.env.STEPS || '').split(';').map(x => x.trim()).filter(Boolean);
  let autoOnly = !STEPS.length;
  for (const st of STEPS) {
    if (/^f\d+$/.test(st)) await frame(+st.slice(1));
    else if (st.startsWith('c:')) { const c = await clickText(st.slice(2)); log.push((c ? 'clic « ' + c.t + ' »' : 'INTROUVABLE ' + st)); if (c) { await p.mouse.click(c.x, c.y); await frame(8); } }
    else if (st.startsWith('k:')) { await p.keyboard.press(st.slice(2)); await frame(4); }
    else if (st.startsWith('t:')) { const ok = await p.evaluate(() => { const i = [...document.querySelectorAll('input[type=text], input:not([type]), textarea')].find(e => e.offsetParent); if (i) { i.focus(); return true; } return false; }); if (ok) await p.keyboard.type(st.slice(2)); await frame(6); }
    else if (st.startsWith('m:')) { const [x, y] = st.slice(2).split(',').map(Number); await p.mouse.click(x, y); await frame(6); }
    else if (st === 'auto') autoOnly = true;
  }
  if (scenarioFile) { await require(path.resolve(scenarioFile))(ctl); }
  else if (autoOnly) {
    if (!STEPS.length) await frame(40); // écran d'accueil
    const seen = [];
    for (let i = 0; i < 6 && n < 110; i++) {
      const s = await findStart(seen); if (!s) { if (i === 0) { await p.keyboard.press('Enter'); await frame(8); await p.mouse.click(640, 400); await frame(8); } break; }
      seen.push(s.t); log.push('clic « ' + s.t + ' »'); await p.mouse.click(s.x, s.y); await frame(14);
    }
    // jeu : touches et souris génériques
    const hold = async (keys, k) => { for (const key of keys) await p.keyboard.down(key); await frame(k); for (const key of keys) await p.keyboard.up(key); };
    const PLAY = process.env.PLAY || '';
    if (PLAY) { // pilotages simples, sans jamais bouger la souris
      // forward : tout droit · shoot : tout droit en tirant · explore : tout droit, saut et interaction · left-attack : vers la gauche en frappant
      await p.mouse.click(640, 380); await frame(4);
      const keys = PLAY === 'left-attack' ? ['ArrowLeft', 'q', 'a'] : ['ArrowUp', 'z', 'w'];
      let k = 0;
      // topdown : vue de dessus, déplacements z q s d et tir à la souris qui tourne (sans la touche « a »)
      while (PLAY === 'topdown' && n < N) {
        const a = k * 0.8, key = ['z', 'd', 's', 'q'][k % 4];
        await p.mouse.move(640 + Math.cos(a) * 300, 360 + Math.sin(a) * 170, { steps: 4 });
        await p.keyboard.down(key); await p.mouse.down(); await frame(14); await p.mouse.up(); await p.keyboard.up(key);
        k++; await retry();
      }
      // dodge : pas de côté à gauche puis à droite en tirant, un petit pas en avant de temps en temps
      while (PLAY === 'dodge' && n < N) {
        const side = k % 4 === 3 ? ['ArrowUp', 'z', 'w'] : k % 2 ? ['ArrowLeft', 'q', 'a'] : ['ArrowRight', 'd'];
        for (const key of side) await p.keyboard.down(key);
        for (let i = 0; i < 3; i++) { await p.mouse.down(); await frame(3); await p.mouse.up(); await frame(2); }
        for (const key of side) await p.keyboard.up(key);
        k++; await retry();
      }
      while (n < N) {
        if (await retry()) continue;
        for (const key of keys) await p.keyboard.down(key);
        await frame(15); k++;
        if (PLAY === 'left-attack') await p.keyboard.press(' ');
        if (PLAY === 'shoot') { await p.mouse.down(); await frame(3); await p.mouse.up(); }
        if (PLAY === 'explore') { if (k % 3 === 1) await p.keyboard.press(' '); if (k % 2 === 0) await p.keyboard.press('e'); }
        if (k % 3 === 0) { const again = await findStart(seen); if (again) { for (const key of keys) await p.keyboard.up(key); seen.push(again.t); log.push('clic « ' + again.t + ' »'); await p.mouse.click(again.x, again.y); await frame(12); await p.mouse.click(640, 380); } }
      }
      for (const key of keys) await p.keyboard.up(key);
    }
    let t = 0;
    while (n < N) {
      await retry();
      const again = await findStart(seen); if (again) { seen.push(again.t); log.push('clic « ' + again.t + ' »'); await p.mouse.click(again.x, again.y); await frame(12); }
      const a = t / 7, mx = 640 + Math.cos(a) * 260, my = 380 + Math.sin(a * 1.3) * 150;
      await p.mouse.move(mx, my, { steps: 3 });
      const phase = t % 6;
      if (phase === 0) await hold(['ArrowRight', 'd'], 18);
      else if (phase === 1) { await p.keyboard.press(' '); await hold(['ArrowUp', 'z', 'w'], 12); }
      else if (phase === 2) { await p.mouse.click(mx, my); await frame(10); }
      else if (phase === 3) await hold(['ArrowLeft', 'q', 'a'], 14);
      else if (phase === 4) { await p.mouse.click(mx, my); await p.keyboard.press(' '); await frame(10); }
      else await hold(['ArrowDown', 's'], 10);
      t++;
    }
  }
  while (n < N) await frame(1);
  if (MODE === 'shot') { let j = 0; for (let i = 0; i < N; i++) { const t = i * 1000 / 30; while (j + 1 < shots.length && shots[j + 1].t <= t) j++; fs.copyFileSync(shots[j].f, `${out}/${pad(i)}.jpg`); } for (const s of shots) fs.unlinkSync(s.f); log.push(shots.length + ' photos'); }
  if (MODE === 'real') { const v = p.video(); await ctx.close(); const vp = await v.path();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(startOffset), '-i', vp, '-t', String(N / 30), '-vf', 'fps=30', '-q:v', '3', '-start_number', '0', `${out}/%04d.jpg`]); fs.unlinkSync(vp); n = fs.readdirSync(out).filter(f => f.endsWith('.jpg')).length; }
  let sound = 'aucun';
  if (SOUND && audioFrom !== null) {
    const a = await son((x) => window.__son && window.__son.used() ? window.__son.finish(x.from, x.dur) : null, { from: audioFrom, dur: N / 30 });
    if (a) { writeWav(path.join(outBase, slug + '.wav'), a.rate, a.b64); sound = 'enregistré'; }
  }
  console.log(JSON.stringify({ slug, frames: n, sound, log, failedHosts: [...failed], errs: [...new Set(errs)].slice(0, 5) }));
  await b.close(); server.close();
})().catch(e => { console.log(JSON.stringify({ slug, fatal: String(e).slice(0, 300) })); process.exit(1); });
