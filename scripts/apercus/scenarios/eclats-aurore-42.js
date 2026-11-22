/**
 * Aperçu 42 s des Éclats d’Aurore — 1920×1080.
 *
 * Titre, création du personnage, camp, archipel des îles volantes, puis
 * sanctuaire des étoiles via le menu TP.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => Boolean(document.getElementById('pseudo')) && Boolean(document.querySelector('#scene canvas')))) break;
    await p.clock.runFor(300);
  }

  // 1. Écran-titre — 5 s.
  await frame(150);
  await p.fill('#pseudo', 'Aurore');
  await frame(10);
  await p.evaluate(() => document.getElementById('bouton-personnaliser').click());
  await frame(30);

  // 2. Création du personnage — 7 s, avec le modèle Garde.
  for (let i = 0; i < 30; i++) {
    const ok = await p.evaluate(() => !document.getElementById('etape-personnalisation').classList.contains('cache'));
    if (ok) break;
    await frame(5);
  }
  await frame(50);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('#liste-modeles button')].find((x) => /Garde/.test(x.innerText));
    if (b) b.click();
  });
  await frame(20);
  await frame(80);

  // 3. Entrée dans le camp — 6 s.
  await p.evaluate(() => document.getElementById('bouton-entrer').click());
  await frame(60);
  await frame(80);
  await p.keyboard.down('w');
  await frame(20);
  await p.keyboard.up('w');
  await frame(20);

  // 4. Menu TP — 1,5 s.
  await p.keyboard.press('t');
  await frame(45);

  // 5. L'archipel — 9 s, marche et double saut.
  await p.evaluate(() => document.querySelector('#ecran-tp [data-monde="vrai"]').click());
  await frame(90);
  await p.keyboard.down('w');
  await frame(45);
  await p.keyboard.press('Space');
  await frame(15);
  await p.keyboard.press('Space');
  await frame(15);
  await p.keyboard.up('w');
  await frame(105);

  // 6. Menu TP — 1,5 s.
  await p.keyboard.press('t');
  await frame(45);

  // 7. Le sanctuaire — 11 s, approche du cristal puis menu TP final.
  await p.evaluate(() => document.querySelector('#ecran-tp [data-monde="etoiles"]').click());
  await frame(60);
  await p.keyboard.down('w');
  await frame(60);
  await p.keyboard.up('w');
  await p.keyboard.press('Space');
  await frame(20);
  await p.keyboard.press('Space');
  await frame(20);
  await frame(50);
  await frame(120);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    chrono: document.getElementById('chrono')?.innerText,
    titre: document.getElementById('pseudo-affiche')?.innerText,
    tp: document.getElementById('ecran-tp')?.className,
  }))));
};
