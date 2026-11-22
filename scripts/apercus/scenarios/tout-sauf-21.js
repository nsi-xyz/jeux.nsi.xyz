/**
 * Aperçu 21 s de TOUT SAUF — 1920×1080.
 *
 * Segments : menu (3 s), monde (6 s), cerveau (12 s) avec une manche
 * complète de 8 directions, l'écran de réussite et le début du niveau 2.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'menu';

  await p.setViewportSize({ width: 1920, height: 1080 });
  const base = new URL('.', p.url()).toString();

  if (segment === 'menu') {
    await frame(90);
    return;
  }

  if (segment === 'monde') {
    await p.goto(new URL('niveaux.html', base).toString(), { waitUntil: 'load' });
    await p.waitForTimeout(900);
    await p.keyboard.down('ArrowRight');
    await frame(45);
    await p.keyboard.up('ArrowRight');
    await p.keyboard.down('ArrowUp');
    await frame(30);
    await p.keyboard.up('ArrowUp');
    await frame(75);
    return;
  }

  if (segment === 'cerveau') {
    await p.goto(new URL('brain.html', base).toString(), { waitUntil: 'load' });
    await p.waitForTimeout(700);

    // Écran d'objectif du niveau 1.
    await frame(30);
    await p.keyboard.press('ArrowUp');

    const keyFor = (instr) => {
      if (!instr) return null;
      if (instr.kind === 'cancel') return 'Space';
      if (instr.kind === 'color') {
        const dirs = ['up', 'down', 'left', 'right'];
        const match = dirs.find((dir) => (instr.map?.[dir] === instr.color) !== Boolean(instr.not));
        return match || null;
      }
      let dir = instr.dir;
      if (instr.nots % 2 === 1) {
        dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[dir];
      }
      return { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir];
    };

    let frames = 30;
    let termine = false;
    while (frames < 300) {
      await frame(2);
      frames += 2;
      const s = await p.evaluate(() => ({
        phase: state.phase,
        correct: state.correct,
        goal: currentLevel().goal,
        instr: state.instruction,
      }));
      if (s.correct >= s.goal) { termine = true; break; }
      if (s.phase === 'playing') {
        // Temps de réaction humain : environ 0,9 s avant de répondre.
        await frame(27);
        frames += 27;
        const key = keyFor(s.instr);
        if (key) await p.keyboard.press(key);
      }
    }
    console.log('BRAIN', JSON.stringify({ termine, frames }));

    // Écran de réussite, puis objectif du niveau suivant (on ne joue pas le niveau 2).
    await frame(45);
    frames += 45;
    try {
      await p.click('#overlay-btn', { timeout: 2000 });
    } catch (error) {
      /* le bouton n'est pas encore là */
    }
    await frame(45);
    frames += 45;
    if (frames < 390) await frame(390 - frames);
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
