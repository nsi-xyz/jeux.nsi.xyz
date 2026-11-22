/**
 * Aperçu 42 s de World War Like 1 — 1920×1080.
 *
 * Écran-titre, cinématique d'assaut au sifflet, menu des cinq missions,
 * puis mission Élimination : progression dans le no man's land, visée,
 * tirs, rechargement et écran de victoire.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  for (let i = 0; i < 80; i++) {
    if (await p.evaluate(() => Boolean(window.WWL))) break;
    await p.clock.runFor(300);
  }

  // 1. Écran-titre — 3,3 s.
  await frame(100);
  await p.evaluate(() => document.getElementById('introStartBtn').click());

  // 2. Cinématique d'assaut — 11,5 s (sifflet, explosions, charge).
  await frame(344);

  // 3. Menu — 4 s : survol des cartes, sélection d'Élimination.
  await frame(30);
  await p.mouse.move(300, 400);
  await frame(18);
  await p.mouse.move(300, 560);
  await frame(18);
  await p.mouse.move(300, 800);
  await frame(18);
  await p.evaluate(() => document.querySelector('[data-mode="elimination"]')?.click());
  await frame(18);
  await p.mouse.move(300, 800);
  await frame(18);

  // 4. Départ de la mission (mode démo : pas de capture de souris).
  await p.evaluate(() => window.WWL.startGame('elimination', true));
  await frame(30);

  // Progression dans le no man's land.
  await p.keyboard.down('KeyW');
  await frame(78);
  await p.keyboard.up('KeyW');
  await frame(8);

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const target = () => p.evaluate(() => {
    const me = window.WWL.getPlayer();
    const enemies = window.WWL.getEnemies();
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of enemies) {
      const distance = Math.hypot(enemy.x - me.x, enemy.z - me.z);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = enemy;
      }
    }
    return best ? { ...best, distance: bestDistance } : null;
  });

  const aimAt = async (enemy, frames = 6) => {
    const from = await p.evaluate(() => ({
      yaw: window.WWL.getCamera().rotation.y,
      pitch: window.WWL.getCamera().rotation.x,
    }));
    const to = await p.evaluate(({ x, y, z }) => {
      const me = window.WWL.getPlayer();
      const dx = x - me.x;
      const dz = z - me.z;
      return {
        yaw: Math.atan2(-dx, -dz),
        pitch: Math.atan2(y - me.y, Math.hypot(dx, dz)),
      };
    }, enemy);
    const delta = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
    for (let i = 1; i <= frames; i++) {
      const t = ease(i / frames);
      await p.evaluate(({ yaw, pitch }) => window.WWL.setLook(yaw, pitch), {
        yaw: from.yaw + delta * t,
        pitch: from.pitch + (to.pitch - from.pitch) * t,
      });
      await frame(1);
    }
  };

  // 5. Combat : salves rapides, deux visées à l'iris, rechargement.
  let gagne = false;
  for (let round = 0; round < 11; round++) {
    const state = await p.evaluate(() => window.WWL.getState());
    if (state.state !== 'playing' || state.health < 55 || ctl.n > 1060) {
      await p.evaluate(() => window.WWL.endGame(true));
      gagne = true;
      break;
    }

    const enemy = await target();
    if (!enemy) {
      await frame(10);
      continue;
    }

    if (round === 2 || round === 7) {
      // Visée à l'iris : champ resserré sur la cible.
      await p.mouse.move(960, 540);
      await p.mouse.down({ button: 'right' });
      await frame(16);
    }

    await aimAt(enemy, round % 3 === 0 ? 9 : 6);
    await frame(2);
    await p.evaluate(() => window.WWL.fire());
    await frame(14);

    if (round === 2 || round === 7) {
      await frame(8);
      await p.mouse.up({ button: 'right' });
      await frame(6);
    }

    if ((await p.evaluate(() => window.WWL.getState().ammo)) <= 0) {
      await p.evaluate(() => window.WWL.reload());
      await frame(24);
    }

    if (round === 4) {
      // Petit sprint vers la tranchée entre deux salves.
      await p.keyboard.down('KeyW');
      await frame(20);
      await p.keyboard.up('KeyW');
    }
    if (round === 8) {
      // Balayage du champ de bataille à droite.
      await p.evaluate(() => window.WWL.setLook(-0.55, -0.06));
      await frame(20);
    }
  }

  if (!gagne) {
    // Dernier regard sur le no man's land avant la victoire.
    await p.keyboard.down('KeyW');
    await frame(26);
    await p.keyboard.up('KeyW');
    await p.evaluate(() => window.WWL.setLook(0.05, -0.07));
    await frame(30);
    await p.evaluate(() => window.WWL.endGame(true));
  }

  // 6. Écran de fin de mission, avec survol des boutons.
  await frame(70);
  await p.mouse.move(960, 660);
  await frame(30);
  await p.mouse.move(1070, 660);
  await frame(30);
  await p.mouse.move(960, 660);
  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);

  console.log('END', JSON.stringify(await p.evaluate(() => ({
    kills: window.WWL.getState().kills,
    shots: window.WWL.getState().shotsFired,
    health: window.WWL.getState().health,
    end: document.getElementById('endTitle')?.innerText,
    endVisible: !document.getElementById('end')?.classList.contains('hidden'),
  }))));
};
