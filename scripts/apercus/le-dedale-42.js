/**
 * Scénario de tournage de l'aperçu 42 s du Dédale.
 *
 * Le module est appelé par github/outils/apercus/capture.js.
 * Segment choisi avec SEGMENT=titre|hall|habitation|stockage|energie|laboratoires|qte|fuite.
 * Chaque segment produit ses images et son WAV ; l'assemblage se fait avec ffmpeg.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'titre';

  const setPlayer = (x, y, angle) => p.evaluate(({ x, y, angle }) => {
    partie.joueur.cachee = null;
    partie.joueur.x = x;
    partie.joueur.y = y;
    partie.joueur.angle = angle;
    partie.joueur.auSpawn = false;
    partie.joueur.traque = false;
  }, { x, y, angle });

  const back = (o, distance) => {
    const dx = Math.sign(o.x - o.sx);
    const dy = Math.sign(o.y - o.sy);
    return {
      x: o.sx + 0.5 - dx * distance,
      y: o.sy + 0.5 - dy * distance,
      angle: Math.atan2(dy, dx),
    };
  };

  const setup = (options = {}) => p.evaluate((options) => {
    const canvas = document.getElementById('ecran');
    canvas.requestPointerLock = null;

    // Graine fixe : la même station pour tous les plans.
    const vraiHasard = Math.random;
    Math.random = () => 0.42;
    lancerPartie();
    Math.random = vraiHasard;

    const lab = partie.lab;
    const sas = lab.portes.find((o) => o.type === 'entree');
    if (sas && options.sasOuvert !== false) {
      sas.ouverte = true;
      sas.ouverture = 1;
      lab.murs[sas.y * lab.taille + sas.x] = 0;
    }

    Object.assign(partie.cartes, options.cards || {});
    if (options.leviers !== undefined) {
      partie.leviers = options.leviers;
      const leviers = lab.interactifs.filter((o) => o.action === 'levier');
      for (let i = 0; i < options.leviers && i < leviers.length; i++) {
        leviers[i].fait = true;
        leviers[i].apparence = leviers[i].apparenceFaite;
      }
    }

    partie.objectifSuivi = null;
    partie.joueur.auSpawn = false;
    partie.joueur.traque = false;
    partie.monstre.x = 0.5;
    partie.monstre.y = 0.5;
    partie.monstre.etat = 'patrouille';
    partie.monstre.chemin = [];
    partie.monstre.tempsChemin = 0;

    const locker = lab.interactifs.find((o) => o.groupe === 'habitation' && o.contientCarte);
    const crate = lab.interactifs.find((o) => o.groupe === 'stockage' && o.contientCarte);
    const lever = lab.interactifs.find((o) => o.action === 'levier' && !o.fait);
    const card = lab.interactifs.find((o) => o.action === 'carte');
    const security = lab.portes.find((o) => o.type === 'securite');
    const cachette = lab.cachettes.find((o) => o.type === 8) || lab.cachettes[0];

    let securityAccess = null;
    if (security) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const x = security.x + dx;
        const y = security.y + dy;
        if (!estMur(lab, x + 0.5, y + 0.5)) {
          securityAccess = { x: x + 0.5, y: y + 0.5, angle: Math.atan2(security.y - y, security.x - x) };
          break;
        }
      }
    }

    const clean = (o) => o && ({ x: o.x, y: o.y, sx: o.sortieX, sy: o.sortieY });
    return {
      locker: clean(locker),
      crate: clean(crate),
      lever: clean(lever),
      card: clean(card),
      cachette: clean(cachette),
      security: security && { x: security.x, y: security.y },
      securityAccess,
      joueur: { x: partie.joueur.x, y: partie.joueur.y, angle: partie.joueur.angle },
    };
  }, options);

  const findMonsterSpot = (min = 8, max = 12) => p.evaluate(({ min, max }) => {
    const lab = partie.lab;
    const px = partie.joueur.x;
    const py = partie.joueur.y;
    for (let r = min; r <= max; r++) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) {
        const x = px + Math.cos(a) * r;
        const y = py + Math.sin(a) * r;
        if (x < 1 || y < 1 || x >= lab.taille - 1 || y >= lab.taille - 1) continue;
        if (estMur(lab, x, y)) continue;
        if (!ligneDeVue(lab, px, py, x, y)) continue;
        return { x, y, angle: Math.atan2(y - py, x - px) };
      }
    }
    return null;
  }, { min, max });

  const startMonster = (spot) => p.evaluate(({ x, y, angle }) => {
    partie.monstre.x = x;
    partie.monstre.y = y;
    partie.monstre.etat = 'chasse';
    partie.monstre.chemin = [];
    partie.monstre.tempsChemin = 0;
    partie.monstre.tempsSansJoueur = 0;
    partie.joueur.traque = true;
    partie.joueur.angle = angle;
    partie.rouge = 0;
  }, spot);

  // ------------------------------------------------------------------ titre
  if (segment === 'titre') {
    await frame(90);
    return;
  }

  // ------------------------------------------------------------------ hall
  if (segment === 'hall') {
    await setup({ sasOuvert: false });
    await setPlayer(30.5, 57.5, -Math.PI / 2);
    await frame(23);
    await p.keyboard.down('ShiftLeft');
    await p.keyboard.down('KeyW');
    await frame(54);
    await p.keyboard.up('KeyW');
    await p.keyboard.up('ShiftLeft');
    await frame(12);
    await p.keyboard.press('KeyE');
    await frame(40);
    await p.keyboard.down('KeyW');
    await frame(27);
    await p.keyboard.up('KeyW');
    await frame(9);
    return;
  }

  // ------------------------------------------------------------------ habitation
  if (segment === 'habitation') {
    const w = await setup();
    const pos = back(w.locker, 3);
    await setPlayer(pos.x, pos.y, pos.angle);
    await frame(30);
    await p.keyboard.down('KeyW');
    await frame(45);
    await p.keyboard.up('KeyW');
    await frame(5);
    await p.keyboard.press('KeyE');
    await frame(10);
    await p.keyboard.down('KeyS');
    await frame(45);
    await p.keyboard.up('KeyS');
    await frame(10);
    await p.keyboard.down('ArrowLeft');
    await frame(20);
    await p.keyboard.up('ArrowLeft');
    return;
  }

  // ------------------------------------------------------------------ stockage + monstre
  if (segment === 'stockage') {
    const w = await setup({ cards: { habitation: true } });
    const pos = back(w.crate, 3);
    await setPlayer(pos.x, pos.y, pos.angle);
    await frame(15);
    await p.keyboard.down('KeyW');
    await frame(40);
    await p.keyboard.up('KeyW');
    await frame(4);
    await p.keyboard.press('KeyE');
    await frame(8);
    await p.keyboard.down('KeyS');
    await frame(40);
    await p.keyboard.up('KeyS');
    const spot = await findMonsterSpot(5, 6);
    if (spot) {
      await startMonster(spot);
      await frame(45);
    } else {
      await frame(45);
    }
    await frame(13);
    return;
  }

  // ------------------------------------------------------------------ énergie
  if (segment === 'energie') {
    const w = await setup({ cards: { habitation: true, stockage: true }, leviers: 2 });
    const pos = back(w.lever, 0);
    await setPlayer(pos.x, pos.y, pos.angle);
    await frame(10);
    await p.keyboard.down('KeyE');
    await frame(120);
    await p.keyboard.up('KeyE');
    await frame(5);
    const recul = back(w.lever, 2);
    await setPlayer(recul.x, recul.y, recul.angle);
    await frame(30);
    return;
  }

  // ------------------------------------------------------------------ laboratoires
  if (segment === 'laboratoires') {
    const w = await setup({ cards: { habitation: true, stockage: true }, leviers: 3 });
    await setPlayer(w.securityAccess.x, w.securityAccess.y, w.securityAccess.angle);
    await frame(20);
    await p.keyboard.press('KeyE');
    await frame(40);
    await p.keyboard.down('KeyW');
    await frame(30);
    await p.keyboard.up('KeyW');
    await setPlayer(w.card.sx + 0.5, w.card.sy + 0.5, Math.atan2(w.card.y - w.card.sy, w.card.x - w.card.sx));
    await frame(10);
    await p.keyboard.press('KeyE');
    await frame(8);
    const recul = back(w.card, 1);
    await setPlayer(recul.x, recul.y, recul.angle);
    await frame(42);
    return;
  }

  // ------------------------------------------------------------------ cachette + QTE
  if (segment === 'qte') {
    const w = await setup({ cards: { habitation: true, stockage: true, laboratoires: true }, leviers: 3 });
    const pos = back(w.cachette, 0);
    await setPlayer(pos.x, pos.y, pos.angle);
    await p.evaluate(() => { agir(partie); });
    await p.evaluate(() => {
      const c = partie.joueur.cachee;
      partie.joueur.cachee.vu = true;
      partie.monstre.x = c.sortieX + 0.5;
      partie.monstre.y = c.sortieY + 0.5;
      partie.monstre.etat = 'chasse';
      partie.monstre.chemin = [];
      partie.monstre.tempsChemin = 0;
      partie.monstre.tempsSansJoueur = 0;
    });
    await frame(30);
    for (let i = 0; i < 4; i++) {
      let key = null;
      for (let t = 0; t < 40 && !key; t++) {
        await frame(2);
        key = await p.evaluate(() => (partie.qte && partie.qte.touche) || null);
      }
      if (key) {
        await p.keyboard.press(key);
        await frame(10);
      }
    }
    await frame(80);
    return;
  }

  // ------------------------------------------------------------------ fuite finale
  if (segment === 'fuite') {
    const w = await setup({ cards: { habitation: true, stockage: true, laboratoires: true }, leviers: 3 });
    await p.evaluate(() => demarrerFuite(partie));
    await setPlayer(30.5, 8.5, -Math.PI / 2);
    await p.evaluate(() => {
      partie.joueur.traque = true;
      partie.monstre.x = 30.5;
      partie.monstre.y = 13.5;
      partie.monstre.etat = 'chasse';
      partie.monstre.chemin = [];
      partie.monstre.tempsChemin = 0;
      partie.monstre.tempsSansJoueur = 0;
    });
    await p.keyboard.down('ShiftLeft');
    await p.keyboard.down('KeyW');
    await frame(180);
    await p.keyboard.up('KeyW');
    await p.keyboard.up('ShiftLeft');
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
