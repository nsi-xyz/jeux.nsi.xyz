/**
 * Aperçu 21 s de Nectar Rush — 960×680 natif.
 *
 * Segments : menu (3 s), jeu (4,5 s), fruit (4,5 s), ennemis (4,5 s),
 * fruit 2 (4,5 s). Le parcours est calculé dans le labyrinthe, pas aléatoire.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'menu';

  await p.setViewportSize({ width: 960, height: 680 });
  await p.addStyleTag({
    content: `
      html, body { width: 960px; height: 680px; overflow: hidden; }
      .cadre { width: 960px; height: 680px; }
      .terrain { width: 960px; height: 680px; border: 0; border-radius: 0; box-shadow: none; }
      .plateau { width: 960px; height: 680px; border: 0; border-radius: 0; box-shadow: none; }
    `,
  });

  if (segment === 'menu') {
    await frame(90);
    return;
  }

  const setup = (options) => p.evaluate((options) => {
    demarrerPartie('facile');

    // Parcours : BFS dans le labyrinthe, direction choisie pour la case suivante.
    window.__chemin = (sx, sy, gx, gy) => {
      const q = [[sx, sy]];
      const prev = new Map([[`${sx},${sy}`, null]]);
      while (q.length) {
        const [x, y] = q.shift();
        if (x === gx && y === gy) break;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          const k = `${nx},${ny}`;
          if (estMur(nx, ny) || prev.has(k)) continue;
          prev.set(k, [x, y]);
          q.push([nx, ny]);
        }
      }
      if (!prev.has(`${gx},${gy}`)) return [];
      const path = [];
      let cur = [gx, gy];
      while (cur) {
        path.push(cur);
        cur = prev.get(`${cur[0]},${cur[1]}`);
      }
      return path.reverse();
    };

    window.__goals = options.goals.map((g) => ({ ...g }));
    window.__suivre = () => {
      const moving = joueur.dir.x !== 0 || joueur.dir.y !== 0;
      let nx = moving ? joueur.cx + joueur.dir.x : joueur.cx;
      let ny = moving ? joueur.cy + joueur.dir.y : joueur.cy;
      if (estMur(nx, ny)) { nx = joueur.cx; ny = joueur.cy; }
      let goal = window.__goals[0];
      if (!goal) { etat.directionDemandee = null; return; }

      // Objectif atteint (ou case suivante = objectif) : on passe au suivant.
      if (nx === goal.x && ny === goal.y) {
        window.__goals.shift();
        goal = window.__goals[0];
        if (!goal) { etat.directionDemandee = null; return; }
      }

      const path = window.__chemin(nx, ny, goal.x, goal.y);
      if (path.length >= 2) {
        etat.directionDemandee = {
          x: path[1][0] - path[0][0],
          y: path[1][1] - path[0][1],
        };
      } else {
        etat.directionDemandee = null;
      }
    };

    const start = options.start;
    joueur.cx = start.x;
    joueur.cy = start.y;
    joueur.dir = { ...start.dir };
    joueur.progress = 0;
    joueur.angle = angleDe(joueur.dir);
    etat.directionDemandee = null;
    etat.invulnerable = 999;

    if (options.enemies) {
      for (let i = 0; i < ennemis.length; i += 1) {
        const e = options.enemies[i % options.enemies.length];
        ennemis[i].cx = e.x;
        ennemis[i].cy = e.y;
        ennemis[i].dir = { x: 0, y: 0 };
        ennemis[i].progress = 0;
      }
    }

    window.__suivre();
  }, options);

  const follow = async (frames) => {
    for (let n = 0; n < frames; n += 3) {
      await p.evaluate(() => window.__suivre());
      await frame(Math.min(3, frames - n));
    }
  };

  if (segment === 'jeu') {
    await setup({
      start: { x: 12, y: 15, dir: { x: 0, y: -1 } },
      goals: [{ x: 12, y: 13 }, { x: 4, y: 1 }, { x: 20, y: 15 }],
    });
    await follow(135);
    return;
  }

  if (segment === 'fruit') {
    await setup({
      start: { x: 11, y: 13, dir: { x: 1, y: 0 } },
      goals: [{ x: 12, y: 13 }, { x: 12, y: 5 }, { x: 4, y: 1 }],
    });
    await follow(135);
    return;
  }

  if (segment === 'ennemis') {
    await setup({
      start: { x: 12, y: 7, dir: { x: -1, y: 0 } },
      goals: [{ x: 4, y: 7 }, { x: 4, y: 1 }, { x: 12, y: 13 }],
      enemies: [{ x: 12, y: 5 }, { x: 12, y: 9 }],
    });
    await follow(135);
    return;
  }

  if (segment === 'fruit2') {
    await setup({
      start: { x: 19, y: 15, dir: { x: 1, y: 0 } },
      goals: [{ x: 20, y: 15 }, { x: 12, y: 13 }, { x: 4, y: 1 }],
    });
    await follow(135);
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
