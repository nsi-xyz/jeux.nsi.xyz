/**
 * Aperçu 42 s de Time Breaker — 1920×1080.
 *
 * Insert coin, écran-titre, appartement de 2026, photo polaroïd, puis trois
 * voyages temporels : Notre-Dame 1804, l'arène de 2067 et Hollywood 1929.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => Boolean(document.getElementById('insert-coin')) && Boolean(window.__game))) break;
    await p.clock.runFor(300);
  }

  // 1. Insert coin, puis écran-titre — 5 s.
  await p.evaluate(() => document.getElementById('insert-coin').click());
  for (let i = 0; i < 80; i++) {
    const ok = await p.evaluate(() => {
      const home = document.getElementById('menu-home');
      const loading = document.getElementById('menu-loading');
      return home && !home.classList.contains('hidden') && loading && loading.classList.contains('hidden');
    });
    if (ok) break;
    await p.clock.runFor(250);
  }
  await p.clock.runFor(2000);
  await frame(150);

  // 3. Appartement de 2026 — 6 s.
  await p.evaluate(() => document.getElementById('play').click());
  await frame(30);
  await frame(150);

  // 4. Photo sur le frigo — 4 s.
  await p.evaluate(() => window.__game.interactWith('photo'));
  await frame(120);
  await p.evaluate(() => document.getElementById('modal-close').click());
  await frame(10);

  // 5. Notre-Dame, 2 décembre 1804 — voyage + 4 s.
  await p.evaluate(() => window.__game.travelTo('1804'));
  await frame(100);
  await frame(120);

  // 6. L'arène des Grands Jeux, 2067 — voyage + 3 s.
  await p.evaluate(() => window.__game.travelTo('2067'));
  await frame(100);
  await frame(90);

  // 7. Hollywood, 1929 — voyage + 3 s.
  await p.evaluate(() => window.__game.travelTo('1929'));
  await frame(100);
  await frame(80);

  // 8. Institut Wells, 2142 — voyage + 4 s.
  await p.evaluate(() => window.__game.travelTo('2142'));
  await frame(100);
  await frame(140);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    id: window.__game.currentId,
    level: document.getElementById('level-label')?.innerText,
    epoch: document.getElementById('epoch')?.innerText,
    objective: document.getElementById('objective')?.innerText,
  }))));
};
