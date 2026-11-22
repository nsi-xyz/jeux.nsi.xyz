/**
 * Aperçu 42 s de Pax Francia — 1920×1080.
 *
 * Accueil, carte interactive, briefing, régions, recherche, rédaction des
 * ordres, analyse d'ORBIS, validation et bilan de l'année 2026.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  const ready = async (sel, tries = 80) => {
    for (let i = 0; i < tries; i++) {
      if (await p.evaluate((s) => Boolean(document.querySelector(s)), sel)) return true;
      await p.clock.runFor(250);
    }
    return false;
  };

  const click = (sel) => p.evaluate((s) => document.querySelector(s)?.click(), sel);
  const modalOpen = (id) => p.evaluate((s) => !document.getElementById(s)?.classList.contains('hidden'), id);
  const waitModal = async (id, tries = 80) => {
    for (let i = 0; i < tries; i++) {
      if (await modalOpen(id)) return true;
      await p.clock.runFor(250);
    }
    return false;
  };

  console.log('HOME', await ready('#startBtn'));
  await frame(120);
  await click('#startBtn');
  await frame(30);

  // Carte : zoom sur la France, glissement, léger dézoom.
  await p.mouse.move(900, 450);
  for (let i = 0; i < 4; i++) {
    await p.mouse.wheel(0, -400);
    await frame(15);
  }
  await frame(30);
  await p.mouse.move(700, 450);
  await p.mouse.down();
  for (let i = 1; i <= 30; i++) {
    await p.mouse.move(700 + i * 10, 450 + i * 3);
    await frame(1);
  }
  await p.mouse.up();
  await frame(30);
  await p.mouse.wheel(0, 300);
  await frame(25);

  // Briefing.
  await click('#briefBtn');
  await frame(112);
  await click('#briefClose');
  await frame(8);

  // Régions.
  await click('#regionsBtn');
  await frame(112);
  await click('#regionsClose');
  await frame(8);

  // Recherche.
  await click('#researchBtn');
  await frame(112);
  await click('#researchClose');
  await frame(8);

  // Ordres.
  await p.evaluate(() => {
    const el = document.getElementById('ordersInput');
    el.value = "Réduire le déficit de 10 Md€ en réformant les niches fiscales.\nProposer un fonds européen de défense avec l’Allemagne et la Pologne.\nRelocaliser une usine de semi-conducteurs à Grenoble.";
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await frame(35);
  await click('#sendBtn');
  console.log('REACTION', await waitModal('reactionPanel'));
  await frame(120);

  // Confirmation et bilan.
  await click('#reactionActions [data-act="confirm"]');
  console.log('REPORT', await waitModal('turnReportScreen'));
  await frame(150);

  // Retour à la carte de 2027.
  await click('#turnReportClose');
  await frame(40);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    year: document.getElementById('cmdYear')?.innerText,
    turn: document.getElementById('hTurn')?.innerText,
    treasury: document.getElementById('hTreasury')?.innerText,
    report: !document.getElementById('turnReportScreen')?.classList.contains('hidden'),
  }))));
};
