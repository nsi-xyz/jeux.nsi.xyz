/** Segment atelier des modèles — 180 images (6 s), 1920×1080. */
module.exports = async ({ p, frame }) => {
  await p.setViewportSize({ width: 1920, height: 1080 });
  for (let i = 0; i < 40; i++) {
    const ok = await p.evaluate(() => Boolean(document.querySelector('canvas')) && document.readyState === 'complete');
    if (ok) break;
    await p.clock.runFor(300);
  }
  await frame(30);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Tourner');
    if (b) b.click();
  });
  await frame(90);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Rapide');
    if (b) b.click();
  });
  await frame(60);
  console.log('ATELIER', JSON.stringify(await p.evaluate(() => ({ titre: document.title }))));
};
