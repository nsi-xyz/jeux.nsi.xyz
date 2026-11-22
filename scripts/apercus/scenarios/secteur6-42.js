/**
 * Aperçu 42 s de Secteur 6 — 1920×1080.
 *
 * Accueil, choix du mode, sélection de l'agent, match à mort sur Les Docks,
 * duels scriptés via l'API de test du jeu, ultime et tableau des scores.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  for (let i = 0; i < 60; i++) {
    const ok = await p.evaluate(() => Boolean(document.querySelector('[data-home-action="play"]')) && Boolean(window.SECTEUR6));
    if (ok) break;
    await p.clock.runFor(300);
  }

  // 1. Accueil — 5 s.
  await frame(150);

  // 2. Modes — 5 s.
  await p.evaluate(() => document.querySelector('[data-home-action="play"]').click());
  await frame(30);
  await frame(120);
  await p.evaluate(() => document.querySelector('#modeList button').click());
  await frame(30);

  // 3. Sélection de l'agent — 5 s, bascule sur SOLDIER.
  await frame(60);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('#agentList button')].find((x) => /SOLDIER/.test(x.innerText));
    if (b) b.click();
  });
  await frame(90);
  await p.evaluate(() => document.getElementById('play').click());
  await frame(30);

  // 4. Match : alliés écartés, quatre duels et un ultime.
  const ecarter = () => p.evaluate(() => {
    const s = window.SECTEUR6;
    const base = s.spawnPoints.ally;
    s.bots.forEach((b, i) => { if (b.team === 'ally') s.teleportBot(i, base[0] + 26 + i * 2, base[2] + 26); });
  });

  const duel = async (index, delta) => {
    const yaw0 = await p.evaluate(() => window.SECTEUR6.yaw);
    for (let i = 1; i <= 15; i++) {
      await p.evaluate(([y, d, k]) => window.SECTEUR6.setLook(y + d * k, 0), [yaw0, delta, i / 15]);
      await frame(1);
    }
    const st = await p.evaluate((idx) => {
      const s = window.SECTEUR6;
      s.setPlayerHealth(s.maxHealth);
      const base = s.spawnPoints.ally;
      s.bots.forEach((b, i) => { if (b.team === 'ally') s.teleportBot(i, base[0] + 26 + i * 2, base[2] + 26); });
      const [px, , pz] = s.position;
      const [dx, , dz] = s.direction;
      const x = px + dx * 5.5;
      const z = pz + dz * 5.5;
      s.teleportBot(idx, x, z);
      s.setBotHealth(idx, 10);
      s.aimAt(x, 1.1, z);
      return { idx, x, z };
    }, index);
    await frame(8);
    await p.evaluate(() => window.SECTEUR6.setTrigger(true));
    for (let i = 0; i < 10; i++) {
      await p.evaluate((idx) => {
        const s = window.SECTEUR6;
        const b = s.bots[idx];
        if (b && b.alive) s.aimAt(b.position[0], 1.1, b.position[2]);
      }, st.idx);
      await frame(4);
      const alive = await p.evaluate((idx) => window.SECTEUR6.bots[idx].alive, st.idx);
      if (!alive) break;
    }
    await p.evaluate(() => window.SECTEUR6.setTrigger(false));
    await frame(20);
  };

  await ecarter();
  await frame(20);
  await duel(5, 0);
  await duel(6, 1.35);
  await p.evaluate(() => { window.SECTEUR6.setUlt(100); window.SECTEUR6.useAbility('F'); });
  await frame(45);
  await duel(7, 1.35);
  await duel(8, 1.35);
  await duel(9, 0);
  await frame(40);

  // 5. Tableau des scores final — maintenu jusqu'à la fin.
  await p.evaluate(() => window.SECTEUR6.setPlayerHealth(window.SECTEUR6.maxHealth));
  await p.keyboard.down('m');
  await frame(80);
  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    agent: window.SECTEUR6.agent,
    score: window.SECTEUR6.score,
    stats: window.SECTEUR6.playerStats,
    ally: window.SECTEUR6.allyScore,
    enemy: window.SECTEUR6.enemyScore,
  }))));
};
