/** Segment visite du Sanctuaire — 540 images (18 s), 1920×1080. */
module.exports = async ({ p, frame }) => {
  await p.setViewportSize({ width: 1920, height: 1080 });
  for (let i = 0; i < 60; i++) {
    const ok = await p.evaluate(() => {
      const b = document.getElementById('boss-enter');
      return b && !b.disabled;
    });
    if (ok) break;
    await p.clock.runFor(300);
  }
  await frame(60);
  await p.evaluate(() => document.getElementById('boss-enter').click());
  await frame(5);
  await p.keyboard.down('KeyW');
  await frame(120);
  await p.keyboard.up('KeyW');
  await frame(10);
  await p.keyboard.down('KeyA');
  await frame(90);
  await p.keyboard.up('KeyA');
  await p.keyboard.down('KeyD');
  await frame(90);
  await p.keyboard.up('KeyD');
  await frame(10);
  await p.keyboard.down('KeyS');
  await frame(120);
  await p.keyboard.up('KeyS');
  await frame(35);
  console.log('SANCTUAIRE', JSON.stringify(await p.evaluate(() => ({ lock: document.pointerLockElement?.id || null, hud: !document.getElementById('boss-hud').hidden }))));
};
