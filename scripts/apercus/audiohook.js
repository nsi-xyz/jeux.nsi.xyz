// Injecté dans la page avant le jeu : enregistre le son du jeu, calé sur le temps du jeu.
// Tous les AudioContext du jeu sont remplacés par un seul OfflineAudioContext, rendu morceau par
// morceau : en temps réel avant le gel du temps, puis exactement 1/30 s par image capturée.
// Les éléments <audio> (musiques, bruitages en fichiers) sont décodés et joués dans ce même contexte.
(() => {
  const SR = 38400, Q = 128;                 // 38 400 Hz : 1/30 s = 1 280 échantillons = 10 blocs de rendu
  const LEN = SR * 120;                      // 2 minutes de son au plus
  const Offline = window.OfflineAudioContext;
  if (!Offline) return;
  const P = Offline.prototype;
  const realSuspend = P.suspend, realResume = P.resume, realStart = P.startRendering;
  const sleep = (ms) => new Promise(r => (window.__realSetTimeout || setTimeout)(r, ms));
  window.__realSetTimeout = window.setTimeout.bind(window);
  const t0 = performance.now();
  let ctx = null, started = false, done = null, busy = Promise.resolve(), stepped = false, pumping = true, base = 0, k = 0;
  // horloge du son : temps de la page avant le gel, puis base + k/30 (une image capturée = 1/30 s)
  const clock = () => stepped ? base + k / 30 : (performance.now() - t0) / 1000;

  const quant = t => Math.floor(t * SR / Q) * Q / SR;
  function context() {
    if (ctx) return ctx;
    ctx = new Offline({ numberOfChannels: 2, length: LEN, sampleRate: SR });
    // le jeu ne doit pas piloter le rendu : resume/suspend/close deviennent sans effet
    ctx.resume = () => Promise.resolve();
    ctx.suspend = () => Promise.resolve();
    ctx.close = () => Promise.resolve();
    Object.defineProperty(ctx, 'state', { get: () => 'running' });
    Object.defineProperty(ctx, 'baseLatency', { get: () => 0.01 });
    Object.defineProperty(ctx, 'outputLatency', { get: () => 0.02 });
    ctx.getOutputTimestamp = () => ({ contextTime: ctx.currentTime, performanceTime: performance.now() });
    ctx.createMediaElementSource = (el) => { const g = ctx.createGain(); el.__out = g; return g; };
    ctx.createMediaStreamSource = () => ctx.createGain();
    ctx.createMediaStreamDestination = () => { const g = ctx.createGain(); g.stream = new MediaStream(); return g; };
    return ctx;
  }
  function renderTo(t) {
    busy = busy.then(async () => {
      const c = context(); t = quant(t);
      if (t <= c.currentTime + 1e-6 || t * SR >= LEN) return;
      const p = realSuspend.call(c, t);
      if (!started) { started = true; done = realStart.call(c); } else realResume.call(c);
      await p;
    }).catch(e => { console.warn('[son]', e && e.message); });
    return busy;
  }
  // avant le gel : le son suit le temps réel
  (async () => { while (pumping) { if (!stepped && ctx) await renderTo(clock()); await sleep(15); } })();

  function FakeAC() { return context(); }
  FakeAC.prototype = P;
  window.AudioContext = FakeAC;
  window.webkitAudioContext = FakeAC;

  // <audio> : décodé une fois, puis joué dans le contexte
  const cache = new Map();
  const decode = (src) => {
    if (!cache.has(src)) cache.set(src, fetch(src).then(r => r.arrayBuffer()).then(b => context().decodeAudioData(b)).catch(() => null));
    return cache.get(src);
  };
  const realPlay = HTMLMediaElement.prototype.play, realPause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.play = function () {
    if (!(this instanceof HTMLAudioElement) || !this.currentSrc && !this.src) return realPlay.call(this);
    const el = this, src = el.currentSrc || el.src, from = el.currentTime || 0;
    if (el.__node) { try { el.__node.stop(); } catch (e) {} }
    decode(src).then(buf => {
      if (!buf) return;
      const c = context(), s = c.createBufferSource(), g = c.createGain();
      s.buffer = buf; s.loop = !!el.loop; s.playbackRate.value = el.playbackRate || 1;
      g.gain.value = el.muted ? 0 : (el.volume ?? 1);
      s.connect(g); g.connect(el.__out || c.destination);
      s.start(c.currentTime, Math.min(from, buf.duration - 0.01));
      el.__node = s; el.__gain = g;
      s.onended = () => { if (el.__node === s) { el.__node = null; el.dispatchEvent(new Event('ended')); } };
    });
    Object.defineProperty(el, 'paused', { configurable: true, get: () => !el.__node });
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () {
    if (this instanceof HTMLAudioElement && this.__node) { try { this.__node.stop(); } catch (e) {} this.__node = null; return; }
    return realPause.call(this);
  };

  // pilotage depuis l'enregistreur
  window.__son = {
    freeze: () => { if (!stepped) { base = (performance.now() - t0) / 1000; stepped = true; } return busy; },
    step: () => { if (!stepped) window.__son.freeze(); k++; return ctx ? renderTo(clock()) : busy; },
    now: async () => { await busy; return clock(); },
    used: () => !!ctx,
    // renvoie le son de [from, from + dur) en PCM 16 bits stéréo, encodé en base64
    finish: async (from, dur) => {
      pumping = false; await busy;
      if (!ctx) return null;
      if (!started) { started = true; done = realStart.call(ctx); } else realResume.call(ctx);
      const buf = await done;
      const a = Math.round(from * SR), n = Math.round(dur * SR);
      const L = buf.getChannelData(0), R = buf.getChannelData(1);
      const out = new Int16Array(n * 2);
      for (let i = 0; i < n; i++) {
        const l = L[a + i] || 0, r = R[a + i] || 0;
        out[2 * i] = Math.max(-1, Math.min(1, l)) * 32767; out[2 * i + 1] = Math.max(-1, Math.min(1, r)) * 32767;
      }
      const bytes = new Uint8Array(out.buffer); let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return { rate: SR, b64: btoa(s) };
    },
  };
})();
