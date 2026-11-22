/**
 * Aperçu 42 s de Dernière Ligne — 1920×1080.
 *
 * Écran-titre, cinématique, lobby d'équipement, difficulté, première vague
 * défendue au fusil depuis la tour, entracte et début de la deuxième vague.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  const active = (sel) => p.evaluate((s) => {
    const e = document.querySelector(s);
    return e && !e.hidden && getComputedStyle(e).display !== 'none';
  }, sel);

  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => Boolean(document.getElementById('btnCommencer')))) break;
    await p.clock.runFor(300);
  }

  // 1. Écran-titre — 5 s.
  await frame(150);
  await p.evaluate(() => document.getElementById('btnCommencer').click());
  await frame(40);
  if (await active('#intro-pass')) {
    await p.evaluate(() => document.getElementById('intro-pass').click());
    await frame(20);
  }

  // 2. Lobby — 4 s.
  await frame(120);
  await p.evaluate(() => document.getElementById('btnLancer').click());
  await frame(30);

  // 3. Difficulté — 1 s.
  await frame(30);
  await p.evaluate(() => document.querySelector('.btnDiff[data-diff="normal"]').click());
  await frame(120);

  // 4. Vague 1 — rafales de fusil jusqu'à l'entracte.
  for (let burst = 0; burst < 6; burst++) {
    if (await active('#entracte')) break;
    await p.evaluate(() => document.getElementById('screen').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })));
    await frame(54);
    await p.evaluate(() => document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })));
    await frame(36);
  }

  // 5. Entracte — 4 s, puis vague 2.
  for (let i = 0; i < 20; i++) {
    if (await active('#entracte')) break;
    await frame(15);
  }
  await frame(120);
  if (await active('#btnContinuer')) {
    await p.evaluate(() => document.getElementById('btnContinuer').click());
    await frame(180);
  }

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    vague: document.getElementById('vague')?.innerText,
    restants: document.getElementById('restants')?.innerText,
    points: document.getElementById('points')?.innerText,
    tour: document.getElementById('coeurPv')?.innerText,
    entracte: !document.getElementById('entracte')?.hidden,
  }))));
};
