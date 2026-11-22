/**
 * Aperçu 42 s de Da Nang 65' — 1920×1080.
 *
 * L'intro est passée avec PRE=200. Le film commence sur le menu, choisit
 * la mission « Défendre », combat autour de l'épave, frappe napalm tracée
 * sur la carte, puis appui aérien HH-3 et minigun.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  // Laisse passer l'intro (les images sont sautées par PRE=200).
  await p.reload({ waitUntil: 'load' });
  await p.waitForTimeout(600);
  await frame(205);

  // 1. Menu : mission Défendre et dossier — 5 s.
  await frame(30);
  await p.click('[data-mission="C"]');
  await frame(20);
  await p.mouse.move(1750, 330);
  await frame(20);
  await p.click('#startBtn');
  await frame(30);

  // 2. Combat au sol autour de l'hélicoptère — 8 s.
  await p.mouse.move(960, 300);
  await p.mouse.down();
  await frame(30);
  await p.keyboard.down('d');
  await frame(25);
  await p.keyboard.up('d');
  await p.keyboard.down('z');
  await frame(20);
  await p.keyboard.up('z');
  await frame(20);
  await p.mouse.up();
  await p.mouse.move(1080, 360);
  await p.mouse.down();
  await frame(35);
  await p.keyboard.press('g');
  await frame(30);
  await p.mouse.up();

  // 3. Napalm : roue des stratagèmes, traînée sur la carte, frappe — 7 s.
  await p.keyboard.press('a');
  await frame(18);
  await p.click('#stratNapalm');
  await frame(12);
  const map = await p.locator('#stratMap').boundingBox();
  if (map) {
    await p.mouse.move(map.x + map.width * 0.22, map.y + map.height * 0.24);
    await p.mouse.down();
    for (let i = 1; i <= 12; i++) {
      await p.mouse.move(
        map.x + map.width * (0.22 + 0.56 * i / 12),
        map.y + map.height * (0.24 + 0.03 * Math.sin(i / 12 * Math.PI))
      );
      await frame(1);
    }
    await p.mouse.up();
  }
  await frame(18);
  await frame(30);
  await frame(45);

  // 4. Hélicoptère HH-3 : minigun vue du ciel — 18 s.
  await p.keyboard.press('a');
  await frame(18);
  await p.click('#stratHeli');
  await frame(25);
  await p.mouse.move(960, 420);
  await p.mouse.down();
  for (let i = 0; i < 540; i++) {
    if (i % 45 === 0) {
      const angle = i / 70;
      await p.mouse.move(
        960 + Math.cos(angle) * 420,
        540 + Math.sin(angle) * 220
      );
    }
    await frame(1);
  }
  await p.mouse.up();
  await frame(40);

  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    hud: document.getElementById('hud')?.className,
    objective: document.getElementById('objective')?.innerText,
    meta: document.getElementById('meta')?.innerText,
    hp: document.getElementById('hpText')?.innerText,
    score: document.getElementById('score')?.innerText,
    strat: document.getElementById('stratagem')?.className,
  }))));
};
