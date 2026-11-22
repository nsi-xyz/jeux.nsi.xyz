/**
 * Aperçu 42 s de Crimson Keep — 1920×1080.
 *
 * Chargement, menu, choix du Colosse, draft de trois attaques, premier combat
 * contre les rats de peste, victoire et carte récompense.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  await p.setViewportSize({ width: 1920, height: 1080 });

  const active = (sel) => p.evaluate((s) => Boolean(document.querySelector(s)?.classList.contains('is-active')), sel);
  const waitActive = async (sel, tries = 80) => {
    for (let i = 0; i < tries; i++) {
      if (await active(sel)) return true;
      await frame(5);
    }
    return false;
  };
  const click = (sel) => p.evaluate((s) => document.querySelector(s)?.click(), sel);

  // Chargement : attendre que le bouton « continuer » soit disponible, puis 4 s.
  for (let i = 0; i < 80; i++) {
    const ok = await p.evaluate(() => {
      const b = document.getElementById('loadingContinueButton');
      return b && !b.hidden;
    });
    if (ok) break;
    await p.clock.runFor(300);
  }
  await frame(120);
  await click('#loadingContinueButton');
  await waitActive('#screen-start');
  await frame(90);

  // Menu et choix du héros.
  await click('#playButton');
  await frame(90);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('#characterGrid .hero-action')].find((x) => /Colosse/.test(x.innerText));
    if (b) b.click();
  });
  await waitActive('#screen-draft');

  // Draft : trois cartes, puis confirmation.
  await frame(30);
  for (let i = 0; i < 3; i++) {
    await p.evaluate((k) => document.querySelectorAll('#draftCardGrid .card-choice')[k]?.click(), i);
    await frame(10);
  }
  await frame(20);
  await click('#draftConfirmButton');
  await waitActive('#screen-battle');
  await frame(60);

  // Combat : jouer les cartes, terminer les tours, jusqu'à la récompense.
  for (let tour = 0; tour < 4; tour++) {
    for (let i = 0; i < 6; i++) {
      const played = await p.evaluate(() => {
        const cards = [...document.querySelectorAll('#cardHandGrid .battle-card')].filter((x) => !x.disabled);
        const b = cards.find((x) => /dégâts/.test(x.innerText)) || cards[0];
        if (!b) return false;
        b.click();
        return true;
      });
      if (!played) break;
      await frame(12);
      if (await p.evaluate(() => document.getElementById('cardTargetDialog').open)) {
        await p.evaluate(() => document.querySelector('#cardTargetList button')?.click());
        await frame(8);
      }
    }
    if (await active('#screen-card-reward')) break;
    await click('#endTurnButton');
    await frame(6);
    if (await p.evaluate(() => document.getElementById('gameMessageDialog').open)) await click('#gameMessageConfirmButton');
    await frame(50);
    if (await active('#screen-card-reward')) break;
  }

  // Coup de grâce : jouer les dernières cartes si la récompense n'est pas encore là.
  for (let i = 0; i < 4; i++) {
    if (await active('#screen-card-reward')) break;
    const played = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('#cardHandGrid .battle-card')].filter((x) => !x.disabled);
      const b = cards.find((x) => /dégâts/.test(x.innerText)) || cards[0];
      if (!b) return false;
      b.click();
      return true;
    });
    if (!played) break;
    await frame(20);
    if (await p.evaluate(() => document.getElementById('cardTargetDialog').open)) {
      await p.evaluate(() => document.querySelector('#cardTargetList button')?.click());
      await frame(15);
    }
  }

  await waitActive('#screen-card-reward', 40);
  await frame(60);
  await p.evaluate(() => document.querySelector('#cardRewardGrid button')?.click());
  await waitActive('#screen-reward', 40);
  await frame(90);
  await click('#skipRewardShopButton');
  await waitActive('#screen-battle', 60);
  await frame(60);
  const played = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('#cardHandGrid .battle-card')].filter((x) => !x.disabled);
    const b = cards.find((x) => /dégâts/.test(x.innerText)) || cards[0];
    if (!b) return false;
    b.click();
    return true;
  });
  if (played) {
    await frame(20);
    if (await p.evaluate(() => document.getElementById('cardTargetDialog').open)) {
      await p.evaluate(() => document.querySelector('#cardTargetList button')?.click());
      await frame(15);
    }
  }
  const reste = 1260 - ctl.n;
  if (reste > 0) await frame(reste);
  console.log('END', JSON.stringify(await p.evaluate(() => ({
    reward: document.getElementById('screen-card-reward')?.classList.contains('is-active'),
    title: document.getElementById('cardRewardTitle')?.innerText,
    hero: document.getElementById('playerHpText')?.innerText,
    floor: document.getElementById('fightLabel')?.innerText,
  }))));
};
