// La Chasse aux diamants : parcours du couloir sans regarder en l'air.
// La caméra ne tourne qu'à l'horizontale, par des mouvements de souris simulés.
module.exports = async (ctl) => {
  const { p, frame, findStart, log } = ctl;
  await frame(30); await p.keyboard.press('Space'); await frame(10);
  const s = await findStart([]); if (s) { log.push('clic « ' + s.t + ' »'); await p.mouse.click(s.x, s.y); await frame(14); }
  await p.mouse.click(640, 380); await frame(4);
  const down = async (keys) => { for (const k of keys) await p.keyboard.down(k); };
  const up = async (keys) => { for (const k of keys) await p.keyboard.up(k); };
  const hold = async (keys, k) => { await down(keys); await frame(k); await up(keys); };
  const turn = async (px, k) => { for (let i = 0; i < k; i++) { await p.evaluate(dx => document.dispatchEvent(new MouseEvent('mousemove', { movementX: dx, bubbles: true })), px / k); await frame(1); } };
  await hold(['z'], 60);                       // vers la poutre
  await hold(['z', 'ShiftLeft'], 50);          // on passe dessous accroupi
  await hold(['z', 'd'], 25); await p.keyboard.press('Space');
  await hold(['z', 'q'], 25);
  await hold(['z'], 22); await p.keyboard.press('e'); await frame(8);   // jusqu'à la porte
  await turn(1428, 30);                        // demi-tour
  await hold(['z'], 40); await p.keyboard.press('Space');
  await hold(['z', 'ShiftLeft'], 50);
  await hold(['z', 'q'], 30);
  await turn(-700, 25);
  while (ctl.n < 450) { await hold(['z', 'd'], 20); await hold(['z', 'q'], 20); }
};
