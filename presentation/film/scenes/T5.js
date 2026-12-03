// STI2D · T5 « Les outils des pros » — 20 s (5 min) · 15 s (3 min) · absente du 90 s
// Un grand établi, cinq postes ; la caméra file de poste en poste (raccords rapides), un·e élève à chaque outil.
// Une rangée de pastilles en haut suit l'enchaînement : CAO 3D · Simulation · Arduino · Impression 3D · Mesures.
//   0 – 2,9 s   CAO 3D : une élève modélise une pièce, qui tourne à l'écran (plan par-dessus l'épaule)
//   3,3 – 5,9   Simulation : sur grand écran, les contraintes se colorent, la courbe se trace ; l'élève montre la zone critique
//   6,3 – 8,9   Arduino : une élève branche un fil, les LED s'allument en chenillard
//   9,3 – 11,9  Impression 3D : la pièce se termine, un élève la sort de l'imprimante et la montre
//  12,3 – 14,9  Mesures : sonde sur la carte, 5,00 V au multimètre, sinusoïde à l'oscilloscope   ← coupe 3 min (mesure réussie)
//  15 – 20     plan large de tout l'établi : les cinq outils nommés, tout fonctionne, l'équipe exulte (tient jusqu'à 20,6 s)
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, v3, toW, mat, mesh, box, cyl, group, makeStage, camShots, camDrift, noShadow } from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { salle } from '../kit/env.js';
import { table, tabouret, portable, imprimante3D, ecranCAO, ecranCode, tasse } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { moniteur, grandEcran, ecranSimu, carteMicro, multimetre, oscilloscope, sonde } from '../kit/extra/t235_outils.js';

const TOP = .78, ZB = -1.5;                 // dessus et axe de l'établi
const X = [-2.9, -1.45, 0, 1.5, 2.95];      // les 5 postes
const NOMS = ['CAO 3D', 'Simulation', 'Arduino', 'Impression 3D', 'Mesures'];
const FEN = [[-1, 2.9], [3.1, 5.9], [6.1, 8.9], [9.1, 11.9], [12.1, 14.95]]; // poste mis en avant (pastille active)

export default {
  id: 'T5',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [12, 26], ombre: { aire: 4.4, cible: [0, .8, -1.5] }, soleil: [2.5, 7, 4.5] }));
    const { scene } = ctx; const S = ctx.S;
    S.salle = salle(scene, { etagere: false, plante: true, fenetreX: .2 });
    table({ parent: scene, x: 0, z: ZB, w: 7.4, d: .8, h: TOP });
    const sur = (x, z = 0) => v3(x, TOP, ZB + z);

    // ---- 1. CAO : moniteur, élève assise
    S.mon = moniteur({ parent: scene, x: X[0] + .1, y: TOP, z: ZB - .05, ry: -.3, ecran: ecranCAO });
    tasse({ parent: scene, x: X[0] + .5, y: TOP, z: ZB + .05 });
    // ---- 2. Simulation : grand écran sur pied derrière l'établi
    S.ecr = grandEcran({ parent: scene, x: X[1], z: ZB - .55, w: 1.15, h: .68, hauteur: 1.42, ecran: ecranSimu });
    // ---- 3. Arduino : carte + plaque d'essai + portable
    S.mc = carteMicro({ parent: scene, x: X[2] - .05, y: TOP, z: ZB - .12, echelle: 1.7 });
    S.pc = portable({ parent: scene, x: X[2] + .55, y: TOP, z: ZB - .1, ry: -.5, ecran: ecranCode });
    S.fil = mesh(cyl(.009, .009, .16, 5), mat(PAL.accent), 0, 0, 0, scene); S.fil.castShadow = false; // fil volant que l'élève branche
    // ---- 4. Impression 3D
    S.imp = imprimante3D({ parent: scene, x: X[3], y: TOP, z: ZB - .1, echelle: 1.45 });
    S.piece = mesh(box(.18 * 1.45, .12 * 1.45, .18 * 1.45), mat(PAL.clair), 0, 0, 0, scene); // la pièce sortie (copie)
    // ---- 5. Mesures : multimètre, oscilloscope, carte à tester
    S.multi = multimetre({ parent: scene, x: X[4] + .45, y: TOP, z: ZB + .05, ry: -.3, echelle: 1.25 });
    S.osc = oscilloscope({ parent: scene, x: X[4] - .1, y: TOP, z: ZB - .2, ry: .12, echelle: 1.1 });
    mesh(box(.22, .015, .16), mat(COMMUN.pcb), X[4] - .2, TOP + .008, ZB + .22, scene);
    [[-.05, .02], [.04, -.03], [.07, .04]].forEach(([dx, dz], i) => mesh(box(.035, .025, .025), mat(i ? 0x1a1f26 : PAL.accent), X[4] - .2 + dx, TOP + .028, ZB + .22 + dz, scene).castShadow = false);
    S.pointTest = v3(X[4] - .2 + .07, TOP + .045, ZB + .26);
    S.sonde = sonde({ parent: scene });
    const cg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    S.cordon = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: COMMUN.rouge })); scene.add(S.cordon);

    // ---- élèves (4, variés)
    S.A = eleve({ parent: scene, fille: true, peau: 'clair', cheveux: 'auburn', coiffure: 'queue', haut: PAL.habits[6], bas: PAL.pantalons[2], chaussures: PAL.clair });
    S.B = eleve({ parent: scene, peau: 'fonce', cheveux: 'noir', coiffure: 'afro', lunettes: true, haut: PAL.habits[0], bas: PAL.pantalons[1], chaussures: PAL.clair });
    S.C = eleve({ parent: scene, fille: true, peau: 'caramel', cheveux: 'noir', coiffure: 'chignon', manchesCourtes: true, haut: PAL.habits[4], bas: PAL.pantalons[0], chaussures: PAL.vif });
    S.D = eleve({ parent: scene, peau: 'beige', cheveux: 'brunFonce', coiffure: 'court', capuche: true, haut: PAL.habits[3], bas: PAL.pantalons[4], chaussures: PAL.clair });
    scene.updateMatrixWorld(true);
    const n = S.mon.normale(); const mW = toW(S.mon.root);
    S.Apos = { x: mW.x + n.x * .66, z: mW.z + n.z * .66, ry: Math.atan2(-n.x, -n.z) };
    tabouret({ parent: scene, x: S.Apos.x + n.x * .05, z: S.Apos.z + n.z * .05 });
    S.Bpos = { x: X[1] + .8, z: ZB - .72, ry: -.35 };
    S.Cpos = { x: X[2] - .05, z: ZB - .72, ry: 0 };
    S.Dpos = { x: (X[3] + X[4]) / 2, z: ZB - .72 };
    [S.A.head, S.B.head, S.C.head, S.D.head].forEach(noShadow);

    // ---- bulles, pastilles, éclats
    S.bA = bulle(scene, 'engrenage'); S.bC = bulle(scene, 'ampoule'); 
    S.pOk = pastille(scene, 'Validé !'); S.pImp = pastille(scene, 'Imprimé !'); S.pMes = pastille(scene, '5,00 V : ça marche !', { largeur: 1.0 });
    S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- plans : un rapproché par poste (avec petite poussée) puis le plan large
    const P = (x, px, py, pz, lx, ly, lz) => ({ pos: [x + px, py, pz], look: [x + lx, ly, lz] });
    S.plans = [
      [P(X[0], 1.15, 1.72, ZB + 2.15, .02, 1.06, ZB - .15), P(X[0], 1.05, 1.68, ZB + 1.95, .02, 1.07, ZB - .15)],
      [P(X[1], .6, 1.65, ZB + 3.4, -.05, 1.3, ZB - .45), P(X[1], .5, 1.62, ZB + 3.15, -.05, 1.31, ZB - .45)],
      [P(X[2], 1.1, 1.85, ZB + 3.3, .25, 1.1, ZB - .3), P(X[2], 1.02, 1.8, ZB + 3.05, .25, 1.11, ZB - .3)],
      [P(X[3], -.7, 1.85, ZB + 3.3, .3, 1.1, ZB - .3), P(X[3], -.6, 1.8, ZB + 3.05, .3, 1.11, ZB - .3)],
      [P(X[4], -.75, 1.85, ZB + 3.3, -.05, 1.1, ZB - .2), P(X[4], -.65, 1.8, ZB + 3.05, -.05, 1.11, ZB - .2)],
    ];
    S.large = { pos: [0, 2.85, 6.3], look: [0, 1.28, -1.4] }; S.large2 = { pos: [-.4, 2.8, 6.0], look: [0, 1.3, -1.4] };

    // ---- texte : titre, rangée des 5 outils (pastilles), étiquettes du plan large
    ctx.ov.standard('Les outils <em>des pros</em>');
    S.rang = ctx.ov.pastilles(NOMS.map(h => ({ html: h })), { left: '96px', top: '58px', maxWidth: '1440px', gap: '14px' });
    S.rang.items.forEach(it => it.css({ fontSize: '40px', padding: '10px 26px', background: 'rgba(var(--bandeRGB),.94)', transformOrigin: '50% 50%' }));
    S.etq = NOMS.map(h => ctx.ov.etiquette(h, 'accent').css({ fontSize: '40px', padding: '8px 24px' }));
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, C, D } = S; const camera = ctx.camera;
    const fin = sstep(15.6, 16.2, t); // tout le monde exulte (plan large)

    // ================= caméra (posée EN PREMIER : les regards « vers la caméra » en dépendent) : rapprochés successifs (raccords rapides), puis plan large
    const Pl = S.plans; const ks = [];
    FEN.forEach(([a, b], i) => { ks.push([Math.max(0, a + .2), Pl[i][0]], [b, Pl[i][1]]); });
    ks.push([15.6, S.large], [21, S.large2]);
    camShots(camera, t, ks);
    camDrift(camera, t, .015);

    // ================= 1. CAO
    S.mon.draw(t, {}, ecranCAO);
    const tapeA = 1 - pulse(t, 1.7, 2.0, 2.7, 3.0) - pulse(t, 15.5, 15.9, 99, 100);
    A.pose(t, { ...S.Apos, ry: S.Apos.ry + .5 * fin, calme: .3 }); A.asseoir(.6); A.pencher(.18 * clamp(tapeA) + .02);
    A.taper(S.mon, t, clamp(tapeA)).main('d', toW(S.mon.souris, 0, .04, 0), pulse(t, .8, 1.1, 1.6, 1.9) * clamp(tapeA));
    A.poing('d', pulse(t, 1.9, 2.15, 2.6, 2.9) + fin).poing('g', fin, .9);
    A.regarder(S.mon.ecranCentre(), clamp(tapeA) + pulse(t, 1.7, 2, 2.6, 2.9)).regarder(camera.position, fin * .8);
    A.sourire(clamp(pulse(t, 1.8, 2.1, 3, 3.5) + fin + .2)).fin();

    // ================= 2. Simulation (grand écran)
    const kS = clamp(prog(t, 3.3, 5.0) + (t > 15 ? 1 : 0));
    S.ecr.draw(t, { k: kS });
    const zone = S.ecr.point(-.42, -.05);
    B.pose(t, S.Bpos); B.pencher(.04);
    B.pointer('d', zone, pulse(t, 4.4, 4.75, 5.5, 5.9)).hanche('g', pulse(t, 3.2, 3.6, 6, 6.4));
    B.applaudir(t, pulse(t, 15.8, 16.1, 17.6, 18)).poing('d', sstep(17.6, 18, t), .95);
    B.regarder(S.ecr.point(0, 0), pulse(t, 3.2, 3.5, 5.0, 5.3)).regarder(zone, pulse(t, 4.4, 4.7, 5.4, 5.8)).regarder(camera.position, pulse(t, 5.4, 5.7, 7, 7.5));
    if (t > 5.5 && t < 6.2) B.hocher(t, pulse(t, 5.5, 5.6, 6.0, 6.2));
    B.sourire(clamp(pulse(t, 5.3, 5.6, 7, 7.5) + fin + .2)).fin();

    // ================= 3. Arduino
    S.pc.draw(t, { avance: clamp(.5 + t * .08), ok: sstep(6.4, 6.8, t) }, ecranCode);
    const branche = sstep(6.6, 7.4, t);  // le fil part de la main et se plante dans la plaque
    const chen = sstep(7.35, 7.5, t);
    S.mc.leds([0, 1, 2, 3, 4].map(i => chen * (((t * 6 - i) % 5 + 5) % 5 < 1.3 ? 1 : .08)));
    S.mc.ledCarte.userData.set(.6 + .4 * Math.sin(t * 9));
    const pFil = toW(S.mc.plaque, -.04, .06, .03);
    C.pose(t, S.Cpos); C.pencher(.32 * pulse(t, 6.3, 6.7, 7.5, 7.9) + .08);
    C.main('d', pFil.clone().add(v3(0, .06 * (1 - branche), 0)), pulse(t, 6.3, 6.7, 7.45, 7.8));
    C.main('g', v3(X[2] - .35, TOP + .03, ZB - .3), pulse(t, 6.3, 6.7, 7.5, 7.9));
    C.poing('d', pulse(t, 7.9, 8.2, 9.2, 9.6) + fin).poing('g', fin, .9).applaudir(t, pulse(t, 8.0, 8.2, 8.8, 9.1) * 0);
    C.regarder(toW(S.mc.plaque, 0, 0, 0)).regarder(camera.position, pulse(t, 8.1, 8.4, 9.2, 9.6) + fin);
    C.sauter(Math.sin(prog(t, 8.0, 8.5) * Math.PI)).sourire(clamp(pulse(t, 7.6, 7.9, 9.3, 9.8) + fin + .2)).fin();
    // fil volant : dans la main droite jusqu'au branchement, puis planté
    const mC = C.mainW('d'); const fP = mC.clone().add(v3(0, .05, 0)).lerp(pFil.clone().add(v3(0, .07, 0)), sstep(7.2, 7.45, t));
    S.fil.position.copy(fP); S.fil.rotation.set(0, 0, .25 * (1 - branche));

    // ================= 4. Impression 3D + 5. Mesures (élève D, entre les deux postes)
    const kI = t < 15.4 ? clamp(.72 + prog(t, 8.6, 10.4) * .28) : prog(t, 15.4, 21);
    S.imp.imprimer(kI, t);
    const sortie = t > 10.9 && t < 15.4; S.imp.pieceG.visible = !sortie && kI > .02;
    const pImp = toW(S.imp.pieceG, 0, .07, 0);
    D.pose(t, { ...S.Dpos, ry: lerp(-.6, .6, sstep(11.8, 12.3, t)) });
    D.tournerVers(v3(0, 0, 3), fin * .7);
    const prise = pulse(t, 10.5, 10.85, 11.0, 11.2), montre = pulse(t, 11.0, 11.3, 11.75, 12.05);
    D.pencher(.25 * prise + .3 * pulse(t, 12.3, 12.7, 15.1, 15.6));
    D.main('d', pImp.clone().add(v3(0, .08, 0)), prise).main('d', D.local(-.12, .45, .34), montre);
    const pt = S.pointTest.clone().add(v3(0, .11, 0));
    D.main('d', pt, pulse(t, 12.35, 12.75, 15.1, 15.5)).main('g', v3(X[4] + .05, TOP + .03, ZB - .05), pulse(t, 12.4, 12.8, 15.1, 15.5));
    D.poing('g', pulse(t, 13.6, 13.9, 14.7, 15.1)).poing('d', fin).poing('g', fin, .9);
    D.regarder(pImp, pulse(t, 9.2, 9.5, 11.0, 11.3)).regarder(D.local(-.1, .65, .4), montre).regarder(toW(S.osc.root, 0, .2, 0), pulse(t, 12.4, 12.7, 13.4, 13.7))
      .regarder(toW(S.multi.root, 0, .1, 0), pulse(t, 13.4, 13.6, 14.6, 15)).regarder(camera.position, fin);
    D.sourire(clamp(pulse(t, 11.1, 11.4, 12.4, 12.8) + pulse(t, 13.6, 13.9, 15, 15.4) + fin + .2)).fin();
    // la pièce sortie : sur le plateau → dans la main → posée sur l'établi
    const pMain = D.mainW('d'); const repos = v3(X[3] + .5, TOP + .09, ZB + .25);
    const pP = (t < 11.0 ? pImp.clone().add(v3(0, .02, 0)) : pMain.clone().add(v3(0, -.04, 0))).lerp(repos, sstep(11.95, 12.3, t));
    S.piece.position.copy(pP); S.piece.visible = t > 10.95; S.piece.rotation.y = .4 * sstep(11, 11.6, t);
    // mesure : sonde dans la main droite, cordon jusqu'au multimètre
    const mesure = sstep(12.9, 13.2, t) * (1 - sstep(15.3, 15.6, t)) + sstep(16.2, 16.6, t);
    S.multi.draw(t, { texte: mesure > .5 ? '5,00 V' : '0,00 V' }); S.osc.draw(t, { k: mesure });
    const enMain = pulse(t, 12.2, 12.4, 15.3, 15.5) > .5;
    S.sonde.root.visible = true; S.sonde.root.position.copy(enMain ? pMain.clone().add(v3(0, .03, 0)) : v3(X[4] + .25, TOP + .015, ZB + .3)); S.sonde.root.rotation.set(enMain ? 0 : Math.PI / 2, 0, enMain ? .1 : .3);
    const ca = S.cordon.geometry.attributes.position; const bM = toW(S.multi.root, -.05, .06, .05), bS = S.sonde.root.position;
    ca.setXYZ(0, bM.x, bM.y, bM.z); ca.setXYZ(1, bS.x, bS.y + .06, bS.z); ca.needsUpdate = true;


    // ================= bulles, pastilles (après la caméra)
    S.bA.montrer(t, .35, 1.8, S.mon.ecranCentre(), camera, { dx: .42, dy: .12 });
    S.bC.montrer(t, 6.25, 7.3, C.tete(), camera, { dx: .27, dy: .45 });
    S.pOk.montrer(t, 5.0, 5.95, S.ecr.point(.55, .75, .05), camera, { dx: -.2, dy: .12 });
    S.pImp.montrer(t, 11.0, 11.95, pImp, camera, { dx: -.45, dy: .32 });
    S.pMes.montrer(t, 13.25, 15.55, toW(S.multi.root, 0, .3, 0), camera, { dx: -.15, dy: .3 });
    if (t < 9) S.eclat.jouer(t, 7.45, pFil, .45); else S.eclat.jouer(t, 10.95, pImp, .5);
    S.eclat2.jouer(t, 13.2, S.pointTest, .4);

    // ================= texte : pastille active = poste filmé ; toutes allumées dans le plan large
    S.rang.voir(1);
    S.rang.items.forEach((it, i) => { const [a, b] = FEN[i]; const act = pulse(t, a, a + .25, b, b + .25), tous = sstep(15.4, 15.9, t);
      const vu = sstep(a, a + .2, t); const on = Math.max(act, tous);
      it.el.className = 'ov-pastille' + (on > .5 ? ' accent' : ''); it.el.style.background = on > .5 ? '' : 'rgba(var(--bandeRGB),.94)';
      it.voir((.72 + .28 * Math.max(on, vu * .5)) * (1 - sstep(15.3, 15.8, t)), { ech: 1 + .06 * act * (1 - tous) }); }); // toutes affichées dès 0 s ; laissent la place aux étiquettes dans le plan large
    S.etq.forEach((e, i) => e.suivre(v3(X[i] + [-.1, 0, 0, -.15, .2][i], [1.95, 2.12, 2.12, 2.12, 2.12][i], ZB - .1), camera, pulse(t, 15.9 + i * .15, 16.25 + i * .15, 99, 100), { ech: .7 + .3 * backOut(prog(t, 15.9 + i * .15, 16.3 + i * .15)) }));
    ctx.ov.intro(t);
  },
};
