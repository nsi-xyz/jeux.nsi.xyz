/** Segment menu + combat de la Cour — 310 images (10,33 s), 1920×1080. */
module.exports = async ({ p, frame }) => {
  await p.setViewportSize({ width: 1920, height: 1080 });
  for (let i = 0; i < 60; i++) {
    const ok = await p.evaluate(() => {
      const l = document.getElementById('game-loading');
      const st = l && getComputedStyle(l);
      return !!document.getElementById('play-button') && l && (l.hidden || st.display === 'none' || st.visibility === 'hidden');
    });
    if (ok) break;
    await p.clock.runFor(300);
  }
  await frame(90);
  await p.evaluate(() => {
    document.getElementById('play-button').click();
    const o = document.getElementById('overlay');
    if (o) o.style.pointerEvents = 'none';
  });
  await frame(5);
  await p.keyboard.down('KeyS');
  await p.mouse.down();
  for (let i = 0; i < 210; i++) {
    if (i % 60 === 0) await p.keyboard.press('e');
    if (i % 80 === 0) await p.keyboard.press('Space');
    await frame(1);
  }
  await p.mouse.up();
  await p.keyboard.up('KeyS');
  await frame(5);
  console.log('COMBAT', JSON.stringify(await p.evaluate(() => ({
    health: document.getElementById('health').innerText,
    score: document.getElementById('score').innerText,
    status: document.getElementById('encounter-status').innerText,
  }))));
};
