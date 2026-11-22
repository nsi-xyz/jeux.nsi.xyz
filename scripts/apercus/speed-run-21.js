/**
 * Aperçu 21 s de Speed Run — 1920×1080.
 *
 * Segments : menu (3 s) + course (18 s : compte à rebours, conduite,
 * résultat). La conduite est simulée dans la boucle du jeu, avec des
 * changements de voie progressifs et un rythme humain.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'menu';

  await p.setViewportSize({ width: 1920, height: 1080 });

  if (segment === 'menu') {
    await frame(90);
    return;
  }

  if (segment === 'course') {
    const base = new URL('.', p.url()).toString();
    await p.goto(new URL('index.html?debug=1', base).toString(), { waitUntil: 'load' });
    await p.waitForTimeout(400);

    await p.evaluate(() => {
      window.__jeu.startEndless();
      window.__jeu.setInput({ forward: true });
    });

    const pilot = () => p.evaluate(() => {
      const game = window.__jeu.app.endless;
      if (!game) return null;
      const st = game.state;
      const cars = window.__jeu.traffic.cars
        .map((c) => {
          const pos = c.model && c.model.car ? c.model.car.group.position : c;
          return pos && Number.isFinite(pos.x) && Number.isFinite(pos.z)
            ? { x: pos.x, z: pos.z }
            : null;
        })
        .filter(Boolean);

      const centres = [-3.6, 0, 3.6];
      const clearances = centres.map((cx) => {
        let best = 120;
        for (const c of cars) {
          if (Math.abs(c.x - cx) > 1.8) continue;
          if (c.z <= st.pos.z) continue;
          best = Math.min(best, c.z - st.pos.z);
        }
        return best;
      });

      const current = centres.reduce((best, cx, i) => (
        Math.abs(cx - st.pos.x) < Math.abs(centres[best] - st.pos.x) ? i : best
      ), 0);

      let target = current;
      if (clearances[current] < 45) {
        for (let i = 0; i < centres.length; i += 1) {
          if (clearances[i] > clearances[target] + 15) target = i;
        }
      }

      const desired = Math.max(-0.12, Math.min(0.12, (centres[target] - st.pos.x) * 0.05));
      const input = { forward: true, left: false, right: false };
      if (st.yaw > desired + 0.015) input.left = true;
      else if (st.yaw < desired - 0.015) input.right = true;
      window.__jeu.setInput(input);

      return {
        x: Number(st.pos.x.toFixed(2)),
        z: Number(st.pos.z.toFixed(1)),
        yaw: Number(st.yaw.toFixed(3)),
        speed: Number(st.speed.toFixed(1)),
        health: Number(game.run.health.toFixed(0)),
        target,
        clearances: clearances.map((v) => Math.round(v)),
      };
    });

    let n = 0;
    while (n < 465) {
      await frame(1);
      n += 1;
      if (n % 15 === 0) {
        const info = await pilot();
        if (n % 45 === 0) console.log('PILOT', n, JSON.stringify(info));
      }
    }

    await p.evaluate(() => window.__jeu.finishEndless(true));
    await frame(75);
    console.log('FIN', JSON.stringify(await p.evaluate(() => window.__jeu.snapshot())));
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
