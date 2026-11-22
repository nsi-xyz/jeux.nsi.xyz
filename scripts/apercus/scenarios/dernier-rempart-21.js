/**
 * Aperçu 21 s du Dernier Rempart — 1400×868 (résolution native du canvas).
 *
 * Segments : accueil (3 s) + défense (18 s). On construit un archer près
 * de la porte, on lance la première vague, puis on suit le combat.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'accueil';

  await p.setViewportSize({ width: 1400, height: 868 });
  const base = new URL('.', p.url()).toString();

  if (segment === 'accueil') {
    await p.goto(new URL('le-dernier-rempart.html', base).toString(), { waitUntil: 'load' });
    await p.waitForTimeout(700);
    await frame(90);
    return;
  }

  if (segment === 'defense') {
    await p.goto(new URL('le-dernier-rempart.html', base).toString(), { waitUntil: 'load' });
    await p.waitForTimeout(500);

    const info = await p.evaluate(() => {
      demarrerPartie();
      etat.or = 200;
      acheter(slots[6], 'archer');
      return {
        tx: slots[6].x,
        ty: slots[6].y,
        turret: Boolean(slots[6].tourelle),
        or: etat.or,
        joueur: { x: joueur.x, y: joueur.y },
      };
    });
    console.log('BUILD', JSON.stringify(info));
    await frame(30);

    await p.evaluate(() => lancerVague());
    await p.keyboard.down('KeyA');
    await frame(18);
    await p.keyboard.up('KeyA');
    await frame(12);

    // Quelques coups d'épée, à intervalles humains, tandis que la vague avance.
    for (let i = 0; i < 10; i++) {
      await p.mouse.click(680, 470);
      await frame(18);
      await p.mouse.click(690, 450);
      await frame(18);
    }

    const reste = 540 - 30 - 18 - 12 - 10 * 36;
    if (reste > 0) await frame(reste);
    console.log('DEFENSE', JSON.stringify(await p.evaluate(() => ({
      phase: etat.phase,
      vague: etat.vague,
      or: etat.or,
      porte: etat.portePV,
      ennemis: ennemis.length,
      tues: etat.tues,
      joueur: { x: Math.round(joueur.x), y: Math.round(joueur.y) },
    }))));
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
