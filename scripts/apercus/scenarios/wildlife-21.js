/**
 * Aperçu 21 s de Wildlife Attack — 1920×1080.
 *
 * Segments : menu (3 s), sélection d'armée (4 s), bataille (11 s),
 * victoire (3 s). Le duel est scripté : deux attaques du joueur,
 * puis le tour de l'IA, puis l'attaque finale.
 */
module.exports = async (ctl) => {
  const { p, frame } = ctl;
  const segment = process.env.SEGMENT || 'menu';

  await p.setViewportSize({ width: 1920, height: 1080 });
  await p.addStyleTag({
    content: `
      @media (min-width: 1200px) {
        .menu-carte { zoom: 1.55; }
        .mise-en-page { grid-template-columns: 800px 520px; gap: 30px; justify-content: center; }
        #grille { width: 800px; height: 800px; max-width: none; }
        .mise-en-page.preparation { grid-template-columns: 1000px; }
        .mise-en-page.preparation .bloc-cote { max-width: 1000px; }
        .fin-carte { zoom: 1.4; }
      }
    `,
  });

  if (segment === 'menu') {
    await frame(90);
    return;
  }

  const setupBattle = (energy) => p.evaluate((energy) => {
    etat.phase = 'partie';
    etat.difficulte = 'facile';
    etat.terrain = tirerTerrain('facile');
    etat.pieces = [];
    etat.fini = false;
    etat.armeeJoueur = ['panda', 'lapin', 'belier', 'taureau', 'crocodile', 'gorille', 'lion'];

    const poser = (id, camp, ligne, colonne, pv) => {
      const piece = creerPiece(id, camp, ligne, colonne);
      if (pv !== undefined) piece.pv = pv;
      etat.pieces.push(piece);
      return piece;
    };

    const gorille = poser('gorille', 'joueur', 5, 3);
    const lion = poser('lion', 'joueur', 5, 5);
    poser('belier', 'joueur', 6, 2);
    poser('crocodile', 'joueur', 6, 6);
    poser('panda', 'joueur', 7, 4);

    const cibleGorille = poser('panda', 'ia', 4, 3, 2);
    const cibleLion = poser('panda', 'ia', 3, 5, 2);
    poser('hyene', 'ia', 2, 2);
    poser('taureau', 'ia', 2, 6);
    poser('aigle', 'ia', 1, 4);

    masquerFin();
    commencerPartie();

    // La sélection et le placement ont déjà eu lieu : on masque leur interface.
    $('choixPieces').hidden = true;
    $('btnValider').hidden = true;
    $('btnRetourMenu').hidden = true;
    $('blocDifficulte').hidden = true;

    etat.energie = { joueur: energy, ia: 2 };
    majScores();
    dessiner();

    return {
      gorille: gorille.id,
      lion: lion.id,
      cibleGorille: cibleGorille.id,
      cibleLion: cibleLion.id,
    };
  }, energy);

  const attaquer = (attaquantId, cibleId) => p.evaluate(({ attaquantId, cibleId }) => {
    const attaquant = pieceParId(attaquantId);
    const cible = pieceParId(cibleId);
    if (!attaquant || !cible) return { erreur: 'piece introuvable' };
    demarrerAction(attaquant);
    if (!etat.action) return { erreur: 'action refusee' };
    etat.action.cibleId = cibleId;
    dessiner();
    confirmerAttaque();
    return {
      energie: etat.energie,
      actions: etat.actionsRestantes,
      fini: etat.fini,
      cibleVivante: Boolean(pieceParId(cibleId)),
    };
  }, { attaquantId, cibleId });

  if (segment === 'selection') {
    await p.evaluate(() => {
      nouvellePartie();
      etat.difficulte = 'facile';
      etat.armeeJoueur = ['panda', 'lapin', 'belier', 'taureau', 'crocodile', 'gorille', 'lion'];
      construireNiveaux();
      construireChoix();
      majEcrans();
      $('btnValider').disabled = false;
      ecrireMessage('Choisissez votre armée et la difficulté, puis validez.');
    });
    await frame(120);
    return;
  }

  if (segment === 'bataille') {
    const ids = await setupBattle(5);
    console.log('BATAILLE', JSON.stringify(ids));
    await frame(60);

    await p.evaluate(({ id }) => {
      const p = pieceParId(id);
      demarrerAction(p);
      if (etat.action) etat.action.cibleId = pieceSur(4, 3) ? pieceSur(4, 3).id : null;
      dessiner();
    }, { id: ids.gorille });
    await frame(30);
    console.log('ATTAQUE1', JSON.stringify(await attaquer(ids.gorille, ids.cibleGorille)));
    await frame(30);

    await p.evaluate(({ id }) => {
      const p = pieceParId(id);
      demarrerAction(p);
      if (etat.action) etat.action.cibleId = pieceSur(3, 5) ? pieceSur(3, 5).id : null;
      dessiner();
    }, { id: ids.lion });
    await frame(30);
    console.log('ATTAQUE2', JSON.stringify(await attaquer(ids.lion, ids.cibleLion)));
    await frame(180);
    return;
  }

  if (segment === 'victoire') {
    const ids = await setupBattle(7);
    console.log('VICTOIRE', JSON.stringify(ids));
    await frame(24);
    await p.evaluate(({ id }) => {
      const p = pieceParId(id);
      demarrerAction(p);
      if (etat.action) etat.action.cibleId = pieceSur(4, 3) ? pieceSur(4, 3).id : null;
      dessiner();
    }, { id: ids.gorille });
    await frame(12);
    console.log('FIN', JSON.stringify(await attaquer(ids.gorille, ids.cibleGorille)));
    await frame(144);
    return;
  }

  throw new Error(`Segment inconnu : ${segment}`);
};
