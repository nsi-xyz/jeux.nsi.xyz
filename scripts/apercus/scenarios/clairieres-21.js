/**
 * Aperçu 21 s des Clairières perdues — 768×528 natif.
 *
 * Segments : titre (3 s), exploration (4,5 s), grotte du sage (5 s),
 * combat (4,5 s), inventaire (4 s).
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'titre';

  await p.setViewportSize({ width: 768, height: 528 });
  await p.addStyleTag({
    content: `
      html, body { width: 768px; height: 528px; overflow: hidden; margin: 0; display: block; background: #10131a; }
      main { padding: 0; text-align: center; }
      h1, .commandes, .aide { display: none; }
      canvas { width: 768px; height: 528px; max-width: none; border: 0; border-radius: 0; box-shadow: none; margin: 0; }
    `,
  });

  if (segment === 'titre') {
    await frame(90);
    return;
  }

  if (segment === 'exploration') {
    await p.evaluate(() => {
      commencerPartie();
      heros.x = 7.5 * TUILE;
      heros.y = 5.5 * TUILE;
      heros.direction = 'droite';
      montrerAccueil("Un sage t'attend à l'est. Trouve la grotte.");
    });
    await p.keyboard.down('ArrowRight');
    await frame(75);
    await p.keyboard.up('ArrowRight');
    await p.keyboard.down('ArrowUp');
    await frame(35);
    await p.keyboard.up('ArrowUp');
    await p.keyboard.down('ArrowLeft');
    await frame(25);
    await p.keyboard.up('ArrowLeft');
    return;
  }

  if (segment === 'grotte') {
    const info = await p.evaluate(() => {
      commencerPartie();
      entrerGrotte();
      delaiSortie = 0;
      accueil = 0;
      heros.x = 8 * TUILE;
      heros.y = 3.8 * TUILE;
      heros.direction = 'haut';
      return { sage: SAGE, heros: { x: heros.x, y: heros.y }, scene };
    });
    console.log('GROTTE', JSON.stringify(info));
    await frame(20);
    for (let i = 0; i < 6; i += 1) {
      await p.keyboard.press('Space');
      await frame(15);
    }
    await frame(40);
    const fin = await p.evaluate(() => ({ epee: inventaire.epee, dialogue: Boolean(dialogue) }));
    if (!fin.epee) await p.evaluate(() => donnerEpee());
    console.log('SAGE', JSON.stringify(fin));
    return;
  }

  if (segment === 'combat') {
    const info = await p.evaluate(() => {
      commencerPartie();
      inventaire.epee = true;
      accueil = 0;
      chargerEcran(0, 0);

      let spot = null;
      for (let l = 2; l < HAUTEUR - 2 && !spot; l += 1) {
        for (let c = 2; c < LARGEUR - 3; c += 1) {
          const x = (c + 0.5) * TUILE;
          const y = (l + 0.5) * TUILE;
          if (!collisionne(x, y, 14, 14) && !collisionne(x + TUILE, y, 14, 14)) {
            spot = { c, l };
            break;
          }
        }
      }

      heros.x = (spot.c + 0.5) * TUILE;
      heros.y = (spot.l + 0.5) * TUILE;
      heros.direction = 'droite';
      ennemis = [new Ennemi(spot.c + 1, spot.l, { type: 'squelette', reveil: 99, pv: 3 })];
      return { spot, heros: { x: heros.x, y: heros.y }, ennemi: { x: ennemis[0].x, y: ennemis[0].y } };
    });
    console.log('COMBAT', JSON.stringify(info));
    await frame(30);
    for (let i = 0; i < 3; i += 1) {
      await p.keyboard.press('Space');
      await frame(25);
    }
    await frame(30);
    return;
  }

  if (segment === 'inventaire') {
    await p.evaluate(() => {
      commencerPartie();
      accueil = 0;
      inventaire.epee = true;
      inventaire.arc = true;
      inventaire.boomerang = true;
      inventaire.marteau = true;
      inventaire.grappin = true;
      inventaire.sacBombes = true;
      basculerInventaire();
    });
    await frame(120);
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
