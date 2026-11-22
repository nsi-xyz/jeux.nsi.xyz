/** Segment accueil de Forteresse — 230 images (7,67 s), 1920×1080. */
module.exports = async ({ p, frame }) => {
  await p.setViewportSize({ width: 1920, height: 1080 });
  for (let i = 0; i < 40; i++) {
    const ok = await p.evaluate(() => Boolean(document.getElementById('campaign-cta')) && document.readyState === 'complete');
    if (ok) break;
    await p.clock.runFor(300);
  }
  await frame(150);
  await p.evaluate(() => window.scrollTo({ top: 520, behavior: 'smooth' }));
  await frame(80);
  console.log('HOME', JSON.stringify(await p.evaluate(() => ({ titre: document.getElementById('hero-title')?.innerText, y: Math.round(scrollY) }))));
};
