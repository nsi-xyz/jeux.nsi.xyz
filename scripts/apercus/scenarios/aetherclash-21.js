/**
 * Aperçu 21 s d'Aetherclash — 1920×1080.
 *
 * Séquence : menu (3 s) + combat classé contre l'IA (18 s). Le deck est
 * mélangé avec une graine fixe pour retrouver Kaelen, Givre, Sélène et les
 * gobelins. On déploie le tank au pont gauche, on gèle la tour adverse,
 * puis on lance l'essaim au pont droit, à rythme humain.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'full';
  const W = 1920, H = 1080;

  await p.setViewportSize({ width: W, height: H });

  const waitLoading = async () => {
    for (let i = 0; i < 80; i++) {
      const done = await p.evaluate(() => {
        const el = document.getElementById('loading');
        if (!el) return true;
        const st = getComputedStyle(el);
        return st.visibility === 'hidden' || Number(st.opacity) < 0.02;
      });
      if (done) return true;
      await p.clock.runFor(350);
    }
    return false;
  };

  const clickText = async (re) => {
    const c = await p.evaluate((src) => {
      const rx = new RegExp(src, 'i');
      for (const el of document.querySelectorAll('button, .btn, [role=button]')) {
        const t = (el.innerText || '').trim().replace(/\s+/g, ' ');
        if (!rx.test(t)) continue;
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width < 8 || r.height < 8 || st.display === 'none' || st.visibility === 'hidden') continue;
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, t };
      }
      return null;
    }, re.source);
    if (c) await p.mouse.click(c.x, c.y);
    return c;
  };

  const closeModalIfOpen = async () => {
    const open = await p.evaluate(() => {
      const m = document.getElementById('modal-layer');
      return m && !m.classList.contains('hidden');
    });
    if (!open) return false;
    const c = await clickText(/entrer dans l.arène|j.ai compris|compris|fermer|continuer/i);
    if (!c) await p.keyboard.press('Escape');
    await frame(3);
    return true;
  };

  const worldPoint = (x, z) => p.evaluate(([wx, wz]) => {
    const s = AC.arena.worldToScreen(wx, 0.1, wz);
    return { x: Math.round(s.x * innerWidth), y: Math.round(s.y * innerHeight) };
  }, [x, z]);

  const battleInfo = () => p.evaluate(() => {
    const b = AC.currentBattle;
    if (!b) return null;
    return {
      phase: b.phase,
      timeLeft: +b.timeLeft.toFixed(1),
      elixir: b.elixir.map((v) => +v.toFixed(1)),
      hand: [...document.querySelectorAll('#hand .battle-card')].map((el) => el.dataset.card),
      units: b.units.length,
      crowns: b.crowns.slice(),
      towers: b.towers.map((t) => Math.round(t.hp)),
    };
  });

  // Léger travelling avant pour lire la mêlée sans quitter la vue d'ensemble.
  const zoomIn = async (steps = 60) => {
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      await p.evaluate((t) => {
        const a = AC.arena;
        const y = 32 + (24 - 32) * t;
        const z = 30 + (22.5 - 30) * t;
        a.cameraBase.set(0, y, z);
        a.camera.position.copy(a.cameraBase);
        a.camera.lookAt(0, 0, 1 + 1 * t);
      }, e);
      await frame(1);
    }
  };

  const pickCard = async (preferred) => p.evaluate((order) => {
    const info = AC.currentBattle;
    const cards = [...document.querySelectorAll('#hand .battle-card')].map((el) => {
      const r = el.getBoundingClientRect();
      const card = AC.CARD_BY_ID[el.dataset.card];
      return { id: el.dataset.card, x: r.x + r.width / 2, y: r.y + r.height / 2, cost: card.cost, spell: !!card.spell };
    });
    const affordable = cards.filter((c) => c.cost <= info.elixir[0]);
    const chosen = order.map((id) => affordable.find((c) => c.id === id)).find(Boolean) || affordable[0];
    return chosen || null;
  }, preferred);

  const deploy = async (x, z, preferred, hold = 12) => {
    const card = await pickCard(preferred);
    if (!card) return null;
    await p.mouse.click(card.x, card.y);
    await frame(3);
    const pt = await worldPoint(x, z);
    await p.mouse.move(pt.x, pt.y, { steps: 4 }).catch(() => {});
    await frame(hold);
    await p.mouse.click(pt.x, pt.y);
    await frame(3);
    return { card: card.id, at: pt };
  };

  if (segment === 'menu') {
    console.log('LOAD', await waitLoading());
    await frame(90);
    return;
  }

  if (segment === 'battle' || segment === 'full') {
    console.log('LOAD', await waitLoading());
    await closeModalIfOpen();

    if (segment === 'full') {
      // Premier geste : lance la musique du menu, puis on laisse vivre l'écran-titre.
      await p.mouse.click(70, 540);
      await frame(88);
    }

    // Graine fixe : le mélange du deck donne Kaelen, Givre, Sélène, Gobelins.
    await p.evaluate(() => {
      let a = 21;
      window.Math.random = function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    });

    await p.click('#btn-ranked');
    await frame(110);
    console.log('START', JSON.stringify(await battleInfo()));

    console.log('D1', JSON.stringify(await deploy(-4.8, 5.3, ['kaelen', 'vyrak', 'selene', 'ronin', 'goblins'], 14)));
    await frame(118);
    console.log('D2', JSON.stringify(await deploy(-5.5, -8.4, ['givre', 'spark'], 16)));
    await zoomIn(60);
    await frame(44);
    console.log('D3', JSON.stringify(await deploy(4.8, 5.3, ['goblins', 'lutin', 'ronin'], 14)));
    await frame(146);
    console.log('END', JSON.stringify(await battleInfo()));
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
