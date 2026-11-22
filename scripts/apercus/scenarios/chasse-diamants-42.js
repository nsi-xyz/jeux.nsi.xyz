/**
 * Aperçu 42 s de La Chasse aux diamants — 1920×1080.
 *
 * Écran-titre, accueil avec la caverne et l'aimant, exploration du couloir,
 * passage accroupi, première grille, fosses sautées et compteur de diamants.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => Boolean(document.getElementById('btn-jouer')))) break;
    await p.clock.runFor(300);
  }

  // 1. Écran-titre — 4 s.
  await frame(120);
  await p.keyboard.press('Space');
  await frame(60);

  // 2. Accueil — 5 s.
  await frame(90);
  await p.evaluate(() => document.getElementById('btn-jouer').click());
  await frame(120);

  // 3. Couloir : marche, premiers diamants, passage accroupi.
  await p.keyboard.down('z');
  await frame(114);
  await p.keyboard.up('z');
  await p.keyboard.down('ControlLeft');
  await p.keyboard.down('z');
  await frame(54);
  await p.keyboard.up('z');
  await p.keyboard.up('ControlLeft');
  await frame(20);

  // 4. Fosses : sauts et diamants.
  for (let i = 0; i < 4; i++) {
    await p.keyboard.down('z');
    await p.keyboard.press('Space');
    await frame(24);
    await p.keyboard.up('z');
    await frame(9);
  }

  // 5. Suite du couloir et nouvelle fosse.
  await p.keyboard.down('z');
  await frame(120);
  await p.keyboard.up('z');
  for (let i = 0; i < 3; i++) {
    await p.keyboard.down('z');
    await p.keyboard.press('Space');
    await frame(24);
    await p.keyboard.up('z');
    await frame(9);
  }
  await frame(180);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    compteur: document.getElementById('compteur')?.innerText,
    chrono: document.getElementById('chrono')?.innerText,
    message: document.getElementById('message')?.innerText,
  }))));
};
