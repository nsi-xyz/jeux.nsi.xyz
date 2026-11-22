/**
 * Aperçu 42 s de Légende 9 — 1920×1080.
 *
 * Accueil, création de carrière, séance photo du premier contrat, tableau de
 * bord, puis deux moments décisifs en 3D : coup franc lointain et passe longue.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  const waitVisible = async (sel, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      if (await p.evaluate((s) => { const e = document.querySelector(s); return e && !e.hidden && getComputedStyle(e).display !== 'none'; }, sel)) return true;
      await frame(5);
    }
    return false;
  };

  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => Boolean(document.getElementById('navCta')))) break;
    await p.clock.runFor(300);
  }

  // 1. Accueil — 4 s.
  await frame(120);
  await p.evaluate(() => document.getElementById('navCta').click());
  await frame(120);

  // 2. Création de carrière — 4 s.
  await p.evaluate(() => document.getElementById('startCareerBtn').click());
  await waitVisible('#photoOverlay.is-open');
  await frame(90);

  // 3. Séance photo — 3 s.
  await waitVisible('[data-ps-close]');
  await p.evaluate(() => document.querySelector('[data-ps-close]')?.click());
  await frame(60);

  // 4. Décisions de saison jusqu'au match.
  for (let i = 0; i < 40; i++) {
    const st = await p.evaluate(() => ({
      play: Boolean(document.querySelector('[data-play]')),
      opt: document.querySelectorAll('[data-option]').length,
      cont: document.querySelectorAll('[data-continue]').length,
    }));
    if (st.play) break;
    if (st.opt) await p.evaluate(() => document.querySelector('[data-option]').click());
    else if (st.cont) await p.evaluate(() => document.querySelector('[data-continue]').click());
    await frame(5);
  }
  await frame(60);

  // 5. Moment décisif 1 : coup franc.
  await p.evaluate(() => document.querySelector('[data-play]')?.click());
  await waitVisible('#heroOverlay.is-open');
  await frame(60);
  await p.mouse.move(960, 800);
  await p.mouse.down();
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    await p.mouse.move(960 + 220 * t + Math.sin(t * Math.PI) * 60, 800 - 250 * t);
    await frame(1);
  }
  await p.mouse.up();
  await frame(160);
  await p.evaluate(() => { const b = document.getElementById('heroContinue'); if (b && !b.hidden) b.click(); });
  await frame(60);

  // 6. Réessai : frappe dans le mur.
  await p.mouse.move(960, 800);
  await p.mouse.down();
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    await p.mouse.move(960 - 140 * t - Math.sin(t * Math.PI) * 40, 800 - 280 * t);
    await frame(1);
  }
  await p.mouse.up();
  await frame(160);
  await p.evaluate(() => { const b = document.getElementById('heroContinue'); if (b && !b.hidden) b.click(); });
  await frame(90);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    spot: document.getElementById('heroSpot')?.innerText,
    tag: document.getElementById('heroTag')?.innerText,
    msg: document.getElementById('heroMsg')?.innerText,
  }))));
};
