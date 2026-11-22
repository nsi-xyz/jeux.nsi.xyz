/**
 * Aperçu 42 s de Hidal’Game — 1920×1080.
 *
 * Parcours : accueil (3 s) → mode présentation → scénario « Le Grand Paris »
 * → bilan de l'année 3 → ville 3D et zoom sur le viaduc → plan du réseau
 * → incident express → courrier → bascule « Soir d'élection » → réélection.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const W = 1920, H = 1080;

  await p.setViewportSize({ width: W, height: H });

  const waitReady = async () => {
    for (let i = 0; i < 80; i++) {
      const ok = await p.evaluate(() => Boolean(document.querySelector('#scene canvas')) && Boolean(document.getElementById('b-commencer')));
      if (ok) return true;
      await p.clock.runFor(400);
    }
    return false;
  };

  const click = async (sel) => {
    const c = await p.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (r.width < 4 || r.height < 4 || st.display === 'none' || st.visibility === 'hidden') return null;
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, sel);
    if (!c) throw new Error(`Introuvable : ${sel}`);
    await p.mouse.click(c.x, c.y);
  };

  const drag = async (x0, y0, x1, y1, steps = 30) => {
    await p.mouse.move(x0, y0);
    await p.mouse.down();
    for (let i = 1; i <= steps; i++) {
      await p.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
      await frame(1);
    }
    await p.mouse.up();
  };

  const flashAndSwitch = async (scenario) => {
    await p.evaluate(() => {
      const d = document.createElement('div');
      d.id = 'fondu-apercu';
      d.style.cssText = 'position:fixed;inset:0;background:#fcfcfc;z-index:99999;opacity:1;transition:opacity .22s ease';
      document.body.appendChild(d);
    });
    await frame(7);
    await p.evaluate((s) => {
      document.querySelector(`#demo-scenarios [data-scenario="${s}"]`)?.click();
    }, scenario);
    await frame(8);
    await p.evaluate(() => {
      const d = document.getElementById('fondu-apercu');
      if (d) d.style.opacity = '0';
    });
    await frame(14);
    await p.evaluate(() => document.getElementById('fondu-apercu')?.remove());
  };

  console.log('READY', await waitReady());

  // 1. Écran d'accueil — 3 s.
  await frame(90);

  // 2. Volet « Présentation » — 1 s.
  await click('#b-demo');
  await frame(30);

  // 3. Scénario Le Grand Paris — 2 s.
  await click('#accueil-scenarios [data-scenario="grand-paris"]');
  await frame(60);

  // 4. Bilan de l'année 3 — 3,5 s.
  await frame(105);

  // 5. Choix du projet — 1,5 s.
  await click('#bilan-projets [data-projet="0"]');
  await frame(45);

  // 6. Vue large de Paris — 1,5 s.
  await frame(45);

  // 7. Travelling et zoom sur le viaduc — 5 s.
  await drag(960, 540, 940, 760, 30);
  for (let i = 0; i < 4; i++) {
    await p.mouse.wheel(0, -700);
    await frame(10);
  }
  await frame(80);

  // 8. Vue rapprochée — 2 s.
  await frame(60);

  // 9. Plan du réseau — 2 s.
  await p.keyboard.press('p');
  await frame(60);

  // 10. Lecture du plan — 2 s.
  await frame(60);

  // 11. Retour à la ville — 1,5 s.
  await p.keyboard.press('p');
  await frame(45);

  // 12. Incident express — 2,5 s.
  await click('#demo [data-demo="incident"]');
  await frame(75);

  // 13. Équipe envoyée, l'incident se résout — 5 s.
  await p.keyboard.press('r');
  await frame(150);

  // 14. Courrier de la ville — 3 s.
  await click('#demo [data-demo="courrier"]');
  await frame(90);

  // 15. Premier choix (courrier ou décision majeure) — 1,5 s.
  const decision = await p.evaluate(() => ({
    evenement: document.getElementById('evenement')?.open === true,
    courrier: document.getElementById('courrier')?.hidden === false,
  }));
  console.log('DECISION', JSON.stringify(decision));
  if (decision.evenement) await click('#evenement-choix [data-choix="0"]');
  else if (decision.courrier) await click('#courrier-choix [data-choix="0"]');
  await frame(45);

  // 16. Bascule vers le soir d'élection — 2 s.
  await flashAndSwitch('election');

  // 17. Fin du mandat et réélection — 3 s.
  await click('#demo [data-demo="annee"]');
  await frame(121);

  console.log('DONE', JSON.stringify(await p.evaluate(() => ({
    annee: document.getElementById('annee')?.innerText,
    pop: document.getElementById('popularite')?.innerText,
    fin: document.getElementById('fin')?.className,
    courrier: !document.getElementById('courrier')?.hidden,
    incident: !document.getElementById('incident')?.hidden,
  }))));
};
