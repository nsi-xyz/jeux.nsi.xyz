// Capture audio temps réel pour les aperçus des jeux du professeur et des portages.
// Injecté avant les scripts du jeu (context.addInitScript) : un seul AudioContext réel est
// partagé par le jeu et les éléments <audio> ; sa sortie est recopiée en PCM par un
// ScriptProcessorNode. Bien plus léger qu'un OfflineAudioContext pompé en temps réel sur
// les jeux à forte chaîne audio (Riposte).
// API : window.__rt.beep(freq, durée, volume), __rt.setScale(k), __rt.pcm(depuis, durée)
// (PCM 16 bits stéréo en base64), __rt.frames(), __rt.now(), __rt.used().
// Capture audio temps réel : un seul AudioContext réel partagé, sortie copiée par ScriptProcessor.
(() => {
  const RealAC = window.AudioContext || window.webkitAudioContext;
  if (!RealAC) return;
  let sharedCtx = null;
  let capScale = 1;
  const taps = new WeakMap();
  const realConnect = AudioNode.prototype.connect;

  function installTap(ctx) {
    if (taps.has(ctx)) return taps.get(ctx);
    const tap = { ctx, chunks: [], frames: 0, sr: ctx.sampleRate, started: performance.now() };
    const bus = ctx.createGain();
    realConnect.call(bus, ctx.destination);
    const sp = ctx.createScriptProcessor(2048, 2, 2);
    const zero = ctx.createGain(); zero.gain.value = 0;
    sp.onaudioprocess = (e) => {
      const ib = e.inputBuffer;
      const l = ib.getChannelData(0);
      const r = ib.numberOfChannels > 1 ? ib.getChannelData(1) : l;
      const len = l.length;
      const L = new Float32Array(len), R = new Float32Array(len);
      L.set(l); R.set(r);
      tap.chunks.push({ t: performance.now(), L, R });
      tap.frames += len;
      const ob = e.outputBuffer;
      for (let c = 0; c < ob.numberOfChannels; c++) ob.getChannelData(c).fill(0);
    };
    realConnect.call(sp, zero); realConnect.call(zero, ctx.destination);
    realConnect.call(bus, sp);
    taps.set(ctx, tap);
    tap.bus = bus; tap.sp = sp;
    return tap;
  }

  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      if (dest && this.context && dest === this.context.destination) {
        const tap = installTap(this.context);
        return realConnect.call(this, tap.bus, ...rest);
      }
    } catch (e) {}
    return realConnect.call(this, dest, ...rest);
  };

  function getShared(opts) {
    if (!sharedCtx) {
      try { sharedCtx = opts !== undefined ? new RealAC(opts) : new RealAC(); }
      catch (e) { sharedCtx = new RealAC(); }
      // Howler (OpenFront) ferme puis recrée son contexte : on garde le même, déjà capté
      try { sharedCtx.close = () => Promise.resolve(); } catch (e) {}
      installTap(sharedCtx);
    }
    return sharedCtx;
  }
  function FakeAC(opts) {
    if (!(this instanceof FakeAC)) return getShared(opts);
    return getShared(opts);
  }
  FakeAC.prototype = RealAC.prototype;
  Object.setPrototypeOf(FakeAC, RealAC);
  window.AudioContext = FakeAC;
  window.webkitAudioContext = FakeAC;

  const mediaHooked = new WeakMap();
  function hookMedia(el) {
    if (mediaHooked.has(el)) return mediaHooked.get(el);
    const ctx = getShared();
    try {
      const src = ctx.createMediaElementSource(el);
      const tap = installTap(ctx);
      realConnect.call(src, tap.bus);
      el.__rtSrc = src;
      mediaHooked.set(el, src);
      return src;
    } catch (e) { mediaHooked.set(el, null); return null; }
  }
  const realPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this instanceof HTMLAudioElement) {
      try { if (!mediaHooked.has(this)) hookMedia(this); } catch (e) {}
    }
    return realPlay.apply(this, arguments);
  };

  function flatten() {
    const tap = sharedCtx && taps.get(sharedCtx);
    if (!tap) return null;
    const total = tap.frames;
    const L = new Float32Array(total), R = new Float32Array(total);
    let o = 0;
    for (const c of tap.chunks) { L.set(c.L, o); R.set(c.R, o); o += c.L.length; }
    return { L, R, sr: tap.sr, frames: total };
  }

  window.__rt = {
    used: () => !!sharedCtx,
    now: () => (sharedCtx ? sharedCtx.currentTime : 0),
    frames: () => { const tap = sharedCtx && taps.get(sharedCtx); return tap ? tap.frames : 0; },
    sampleRate: () => (sharedCtx ? sharedCtx.sampleRate : 0),
    setScale: (s) => { capScale = s; },
    beep: (freq = 880, dur = 0.15, vol = 0.25) => {
      const ctx = getShared();
      const tap = installTap(ctx);
      const o = ctx.createOscillator(), g = ctx.createGain();
      g.gain.value = vol; o.frequency.value = freq;
      realConnect.call(o, g); realConnect.call(g, tap.bus);
      o.start(); o.stop(ctx.currentTime + dur);
    },
    // renvoie PCM16 stéréo base64 entre fromSec et fromSec+durSec, ou la fin si fromSec négatif
    pcm: (fromSec, durSec) => {
      const f = flatten(); if (!f) return null;
      let a = fromSec < 0 ? Math.max(0, f.frames - Math.round(durSec * f.sr)) : Math.round(fromSec * f.sr);
      let n = Math.round(durSec * f.sr);
      if (a + n > f.frames) n = Math.max(0, f.frames - a);
      const out = new Int16Array(n * 2);
      for (let i = 0; i < n; i++) {
        const l = f.L[a + i] || 0, r = f.R[a + i] || 0;
        out[2 * i] = Math.max(-1, Math.min(1, l * capScale)) * 32767;
        out[2 * i + 1] = Math.max(-1, Math.min(1, r * capScale)) * 32767;
      }
      const bytes = new Uint8Array(out.buffer);
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return { rate: f.sr, b64: btoa(s), frames: f.frames, start: a, n };
    },
  };
})();
