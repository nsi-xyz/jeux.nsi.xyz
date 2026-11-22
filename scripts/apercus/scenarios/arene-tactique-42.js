/**
 * Aperçu 42 s d'Arène tactique — 1920×1080.
 *
 * Menu de partie, phase d'achat, manche en cours (Guerrier, épée, cristaux,
 * HUD, capture) et écran de victoire.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => Boolean(window.__arene) && Boolean(document.getElementById('entrer')))) break;
    await p.clock.runFor(300);
  }

  // 1. Menu de partie — 5 s.
  await frame(150);
  await p.click('#entrer');
  await frame(90);

  // 2. Phase d'achat — 3 s, puis fermeture et lancement de la manche.
  await frame(50);
  await p.evaluate(() => document.getElementById('achat-fermer').click());
  await frame(40);
  await p.evaluate(() => window.__arene.partie.commencerManche());
  await frame(30);

  // 3. Manche — 23 s : avancée, coups, strafes et saut.
  await p.keyboard.down('KeyW');
  for (let i = 0; i < 10; i++) {
    await p.keyboard.press('f');
    if (i === 4) { await p.keyboard.down('KeyA'); await frame(30); await p.keyboard.up('KeyA'); }
    if (i === 8) { await p.keyboard.down('KeyD'); await frame(30); await p.keyboard.up('KeyD'); }
    await frame(20);
  }
  await p.keyboard.up('KeyW');
  await frame(20);
  await p.keyboard.press('Space');
  for (let i = 0; i < 3; i++) { await p.keyboard.press('f'); await frame(15); }
  await p.keyboard.down('KeyA'); await frame(60); await p.keyboard.up('KeyA');
  await p.keyboard.down('KeyD'); await frame(60); await p.keyboard.up('KeyD');
  await p.keyboard.down('KeyW'); await frame(100); await p.keyboard.up('KeyW');
  await frame(100);

  // 4. Écran de victoire — 7 s.
  await p.evaluate(() => window.__arene.afficherFinPartie({
    gagnant: 'bleu', equipeJoueur: 'bleu', manches: { bleu: 5, rouge: 2 },
  }));
  await frame(210);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    phase: window.__arene.partie?.phase,
    score: window.__arene.partie?.score,
    fin: !document.getElementById('fin-partie')?.hidden,
    titre: document.getElementById('fin-titre')?.innerText,
  }))));
};
