/**
 * Aperçu 42 s d'Arène Néon — 1440×900 (cadre 16:10, comme les cartes).
 *
 * Titre, choix du mode, unité CANON, carte du monde, niveau NÉON :
 * objectif, vagues, tirs au fusil à pompe, sauts, puis marchand ambulant.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1440, height: 900 });

  for (let i = 0; i < 80; i++) {
    const ready = await p.evaluate(() => typeof game !== 'undefined' && game.state === 'title');
    if (ready) break;
    await p.clock.runFor(300);
  }

  const center = async (selector) => {
    const box = await p.locator(selector).first().boundingBox();
    if (!box) return null;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  // 1. Titre — 3,5 s.
  await frame(105);
  const play = await center('#btnMenuPlay');
  if (play) await p.mouse.move(play.x, play.y);
  await frame(12);
  await p.click('#btnMenuPlay');

  // 2. Choix du mode — 3 s : survol d'Histoire, difficulté.
  await frame(30);
  const story = await center('#btnModeStory');
  if (story) await p.mouse.move(story.x, story.y);
  await frame(30);
  await p.click('#btnModeStory');

  // 3. Choix de l'unité — 4 s : survol des quatre cartes, choix du CANON.
  for (const hero of ['tireur', 'lame', 'sniper', 'canon']) {
    const c = await center(`.hero-card[data-hero="${hero}"]`);
    if (c) await p.mouse.move(c.x, c.y);
    await frame(24);
  }
  await p.click('.hero-card[data-hero="canon"]');

  // 4. Carte du monde — 3,5 s : survol de NÉON.
  await frame(30);
  const stage = await center('#stageCard0');
  if (stage) await p.mouse.move(stage.x, stage.y);
  await frame(30);
  await p.click('#stageCard0');

  // 5. Niveau : bandeau d'objectif — 3,7 s.
  await frame(110);

  const objective = await p.evaluate(() => game.objective?.id || null);
  const canJump = objective !== 'nojump';

  // Combat : visée au curseur, tir maintenu, approche des robots, sauts.
  const aim = () => p.evaluate(() => {
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of enemies) {
      if (enemy.dead || enemy.born > 0) continue;
      const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = enemy;
      }
    }
    if (best) {
      mouse.inside = true;
      mouse.down = true;
      mouse.x += (best.x - mouse.x) * 0.38;
      mouse.y += (best.y - mouse.y) * 0.38;
    }
    if (player.hp < 55) player.hp = 110;
  });

  const info = () => p.evaluate(() => {
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = enemy;
      }
    }
    return {
      x: player.x,
      dx: best ? best.x - player.x : 0,
      enemies: enemies.filter((enemy) => !enemy.dead).length,
    };
  });

  let direction = null;
  const steer = async (next) => {
    if (direction === next) return;
    if (direction) await p.keyboard.up(direction === 'L' ? 'KeyA' : 'KeyD');
    direction = next;
    if (direction) await p.keyboard.down(direction === 'L' ? 'KeyA' : 'KeyD');
  };

  for (let i = 0; i < 660; i++) {
    const state = await info();
    let next = null;
    if (state.x < 140) next = 'R';
    else if (state.x > 820) next = 'L';
    else if (state.dx > 70) next = 'R';
    else if (state.dx < -70) next = 'L';
    await steer(next);
    await aim();
    if (canJump && i % 75 === 45) await p.keyboard.press('Space');
    await frame(1);
  }
  await steer(null);

  // 6. Marchand ambulant — 5,2 s : crédits, survol des offres, achat.
  await p.evaluate(() => {
    mouse.down = false;
    enemies.length = 0;
    game.levelKilled = game.levelTotal;
    game.credits = Math.max(game.credits + 40, 120);
    game.merchantBought = {};
    updateHUD();
    openMerchant();
  });
  await frame(45);
  const cards = await p.locator('.merchant-card').all();
  for (let i = 0; i < Math.min(3, cards.length); i++) {
    const box = await cards[i].boundingBox();
    if (box) await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await frame(14);
  }
  const first = await cards[0]?.boundingBox();
  if (first) {
    await p.mouse.click(first.x + first.width / 2, first.y + first.height / 2);
    await frame(22);
  }
  const go = await center('#btnMerchantGo');
  if (go) await p.mouse.move(go.x, go.y);
  await frame(20);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    state: game.state,
    credits: game.credits,
    killed: game.levelKilled,
    total: game.levelTotal,
    wave: game.waveIndex + 1,
    merchant: !document.getElementById('screen-merchant').classList.contains('hidden'),
    offers: game.merchantOffers,
  }))));
};
