/**
 * Aperçu 42 s de Ligue 042 — 1440×900.
 *
 * Accueil et sept épreuves, création d'un athlète, concours à 3 points
 * (tirs au bon timing), puis concours de dunk : charge, composition,
 * saut et classement.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1440, height: 900 });

  for (let i = 0; i < 80; i++) {
    const ready = await p.evaluate(() => Boolean(window.Game3PT));
    if (ready) break;
    await p.clock.runFor(300);
  }

  // 1. Accueil — 3,3 s.
  await frame(100);

  // 2. Descente dans les sept épreuves — 4 s.
  await p.mouse.move(720, 450);
  for (let i = 0; i < 5; i++) {
    await p.mouse.wheel(0, 420);
    await frame(18);
  }
  await frame(30);

  // 3. Retour en haut et création d'un athlète — 1 s.
  await p.evaluate(() => window.scrollTo(0, 0));
  await frame(12);
  await p.click('#btn-create');
  await frame(20);

  // 4. Création : coiffure, équipe, validation — 5,3 s.
  await p.click('[data-style="boucle"]');
  await frame(20);
  await p.mouse.move(720, 450);
  await p.mouse.wheel(0, 520);
  await frame(18);
  await p.click('[data-team="1"]');
  await frame(18);
  await p.click('#btn-creator-ok');
  await frame(30);

  // 5. Concours à 3 points — 8 s.
  await p.click('[data-game="3pt"]');
  await frame(20);
  await p.keyboard.press('Space');
  await frame(25);

  const shoot = async () => {
    await p.keyboard.press('z');
    await frame(8);
    await p.keyboard.down('a');
    for (let i = 0; i < 90; i++) {
      const d = await p.evaluate(() => {
        const s = window.Game3PT.debug();
        return { p: s.power, zone: s.zone, charging: s.charging };
      });
      if (!d.charging) break;
      if (d.p >= d.zone.start && d.p <= d.zone.start + d.zone.width) break;
      await frame(1);
    }
    await p.keyboard.up('a');
    await frame(9);
    await frame(14);
  };

  await shoot();
  await shoot();
  await shoot();
  await shoot();
  await shoot();
  await shoot();
  await frame(20);

  // 6. Retour à l'accueil, puis concours de dunk — 1,5 s.
  await p.click('#btn-home-brand');
  await frame(12);
  await p.evaluate(() => window.scrollTo(0, 0));
  await frame(8);
  await p.click('[data-game="dunk"]');
  await frame(20);

  // 7. Dunk : mise en route, charge de détente — 5 s.
  await p.keyboard.press('Space');
  await frame(30);
  for (let i = 0; i < 20; i++) {
    if (await p.evaluate(() => window.Dunk.debug().phase === 'charge')) break;
    await frame(6);
  }
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < 10; i++) await p.keyboard.press('Space');
    await frame(30);
  }
  for (let i = 0; i < 20; i++) {
    if (await p.evaluate(() => window.Dunk.debug().phase === 'prepare')) break;
    await frame(6);
  }

  // 8. Composition du dunk — 3 s.
  for (const move of ['head', 'spin', 'wind']) {
    const card = await p.$(`[data-move="${move}"]`);
    if (card) await card.click();
    await frame(18);
  }
  await p.click('#btn-dk-jump');
  await frame(12);

  // 9. Saut — 3 s.
  await frame(85);
  for (let i = 0; i < 20; i++) {
    if (await p.evaluate(() => window.Dunk.debug().phase === 'result')) break;
    await frame(8);
  }

  // 10. Résultat du dunk, puis classement.
  const rest = 1260 - ctl.n;
  const resultHold = Math.min(80, Math.max(40, rest - 80));
  await frame(resultHold);
  await p.click('#btn-dk-ranking');
  await frame(25);
  const close = await p.$('#modal-ranking-ok');
  if (close) {
    const box = await close.boundingBox();
    if (box) await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  }
  await frame(30);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    athlete: document.getElementById('char-team')?.innerText,
    three: window.Game3PT.debug() && { shots: window.Game3PT.debug().shots, made: window.Game3PT.debug().made },
    dunk: window.Dunk.debug() && { phase: window.Dunk.debug().phase, hits: window.Dunk.debug().hits, moves: window.Dunk.debug().moves },
    ranking: document.getElementById('dk-ranking')?.innerText,
    modal: !document.getElementById('modal-ranking').hidden,
  }))));
};
