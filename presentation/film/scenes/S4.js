// SI · S4 « Ensemble, on va plus loin » — 35 s (5 min) · 25 s (3 min) · 15 s (90 s)
// Quatre élèves autour d'une table, un robot SUIVEUR DE LIGNE sur sa piste noire.
// Découpage (chaque coupe de format tombe sur un moment « fini ») :
//   0 –  5 s  le robot suit la ligne, les idées fusent (plan large validé)
//   5 –  7 s  il rate le virage (gros plan table)            ┐
//   7 –  9,5  une élève corrige le code (plan portable)      ├ acte 1 : coupe 90 s à 15 s, sur le tope-là
//  9,8 – 15   2e essai réussi, « Ça marche ! », tope-là      ┘
//  15 – 25    « plus loin » : plus vite, plan rapproché qui suit le robot ; un élève rejoint la table (coupe 3 min)
//  25 – 35    défi suivant : un obstacle sur la piste, le robot le détecte et s'arrête ; l'équipe exulte
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, v3, vlerp, toW, mat, mesh, box, makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN, hex, rgba } from '../kit/palette.js';
import { salle } from '../kit/env.js';
import { table, tableau, tabouret, portable, robot, piste, postit, tasse, carnet, plante, mainLevee, fondTableau, ecranCode, ecranCAO } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';

// intégrale d'une rampe lissée : vitesse 0 → 1 en `a` secondes à partir de x = 0 (donne une distance)
const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };

/** Croquis du tableau : robot suiveur vu de dessus, piste, chaîne d'information. */
function dessinTableau(g, w, h) {
  fondTableau(g, w, h, 'ROBOT SUIVEUR · v2');
  const d = mainLevee(g, 42); const bleu = hex(PAL.primaire), vif = hex(PAL.vif);
  // vue de dessus : châssis, roues, carte, barre de capteurs (surlignée)
  g.strokeStyle = bleu; g.lineWidth = 4.5; d.rect(200, 250, 240, 290); d.rect(150, 330, 44, 150); d.rect(446, 330, 44, 150);
  g.lineWidth = 3.5; d.rect(250, 330, 140, 100); d.rect(272, 352, 40, 30); d.rect(330, 352, 40, 30); d.rect(250, 455, 140, 60);
  d.rect(215, 196, 210, 40); [250, 320, 390].forEach(x => d.circ(x, 216, 11));
  g.strokeStyle = rgba(PAL.accent, .95); g.lineWidth = 7; d.circ(320, 214, 124 / 1.25);
  // ligne noire sous les capteurs
  g.strokeStyle = '#1d2733'; g.lineWidth = 12; d.line([[320, 120], [320, 190]]);
  // cotes
  g.strokeStyle = vif; g.lineWidth = 2.5; d.line([[150, 600], [490, 600]]); d.line([[150, 585], [150, 615]]); d.line([[490, 585], [490, 615]]);
  g.fillStyle = vif; g.font = '600 30px Inter, system-ui, sans-serif'; g.fillText('220', 292, 640);
  // piste dessinée + robot en chemin
  g.fillStyle = bleu; g.font = '600 26px Inter, system-ui, sans-serif'; g.fillText('la piste', 700, 160);
  g.strokeStyle = '#1d2733'; g.lineWidth = 9; g.beginPath();
  [[720, 300], [800, 215], [960, 200], [1090, 240], [1110, 330], [1010, 395], [840, 400], [740, 370]].forEach(([x, y], i, a) => { const n = a[(i + 1) % a.length]; if (!i) g.moveTo(x, y); g.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2); });
  g.closePath(); g.stroke();
  g.strokeStyle = vif; g.lineWidth = 4; d.rect(930, 180, 50, 40); d.arrow(990, 196, 1050, 210);
  // chaîne d'information
  g.strokeStyle = bleu; g.lineWidth = 3.5; g.font = '600 28px Inter, system-ui, sans-serif'; g.fillStyle = bleu;
  [['capteurs', 690], ['carte', 900], ['moteurs', 1100]].forEach(([s, x]) => { d.rect(x, 480, 160, 70); g.fillText(s, x + 80 - g.measureText(s).width / 2, 525); });
  d.arrow(852, 515, 896, 515); d.arrow(1062, 515, 1096, 515);
  g.fillStyle = hex(PAL.neutre); g.font = 'italic 500 26px Inter, system-ui, sans-serif'; g.fillText('ligne à gauche → tourne à gauche', 700, 610);
  // post-it
  [[1180, 60, hex(COMMUN.postit), -.06], [1080, 660, hex(COMMUN.postit), .05], [1240, 630, '#bcd7f6', -.04], [560, 660, '#e9eef5', .07]].forEach(([x, y, c, r]) => {
    g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(6, 8, 130, 120); g.fillStyle = c; g.fillRect(0, 0, 130, 120);
    g.strokeStyle = rgba(PAL.primaire, .7); g.lineWidth = 4; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(18, 34 + k * 28); g.lineTo(98 + d.R() * 20, 34 + k * 28 + d.jit()); g.stroke(); } g.restore(); });
}

export default {
  id: 'S4',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [13, 26], ombre: { aire: 4.6, cible: [0, .6, -.5] } }));
    const { scene } = ctx; const S = ctx.S;
    S.salle = salle(scene); plante({ parent: scene, x: 4.1, z: -2.6 });

    // ---- mobilier
    const T = S.T = { x: .35, z: -.35, w: 2.7, d: 1.35, top: .78 };
    S.table = table({ parent: scene, x: T.x, z: T.z, w: T.w, d: T.d, h: T.top });
    const sur = S.sur = new THREE.Group(); sur.position.set(T.x, T.top, T.z); scene.add(sur); // repère « dessus de table »
    S.board = tableau({ parent: scene, x: -2.35, z: -1.2, ry: .55, hauteur: 1.52, dessin: dessinTableau });
    S.pc = portable({ parent: sur, x: 1.08, z: .1, ry: 1.2, ecran: ecranCode });
    postit({ parent: sur, x: -1.2, z: -.5, ry: .3 }); postit({ parent: sur, x: -1.08, z: -.58, ry: -.2, couleur: 0xbcd7f6 }); postit({ parent: sur, x: .75, z: -.55, ry: -.4 });
    tasse({ parent: sur, x: .85, z: .52 }); carnet({ parent: sur, x: .98, z: -.45, ry: .5, echelle: .8 });

    // ---- piste noire + robot suiveur de ligne
    S.piste = piste([[-.6, .44], [0, .42], [.3, .42], [.5, .3], [.52, .05], [.4, -.3], [.1, -.45], [-.5, -.44], [-1.0, -.36], [-1.17, 0], [-1.0, .36]], { parent: sur, largeur: .04 });
    S.robot = robot({ type: 'suiveur', parent: sur, echelle: 1.12 });
    const P = S.piste, L = P.longueur;
    const plusProche = (x, z) => { let bu = 0, bd = 1e9; for (let i = 0; i < 400; i++) { const p = P.courbe.getPointAt(i / 400); const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bu = i / 400; } } return bu; };
    S.sM = plusProche(.22, .42) * L;           // abscisse où commence le virage raté
    S.sObs = plusProche(-1.1, .2) * L;          // abscisse de l'obstacle (bout gauche de la piste, près de A)
    // Vitesses (m/s) : v1 = 1er essai, v2 = 2e essai, vR = « plus vite » à partir de 15 s. vR est AJUSTÉE pour que le robot
    // s'arrête 36 cm avant l'obstacle exactement à tb + b (freinage de durée b commencé à tb) : on prend le nombre de tours
    // qui donne la vitesse la plus proche de 0,42 m/s.
    const v1 = .29, v2 = .3, b = 1.1; S.tb = 28.3; S.sR = S.sM - .32; // sR : départ du 2e essai (après la marche arrière)
    const tau = S.tb + b / 2; let vR = 0;
    for (let k = -1; k < 6; k++) { const v = v2 + (S.sObs - .36 + k * L - S.sR - v2 * (tau - 10.1)) / (tau - 15.5); if (Math.abs(v - .42) < Math.abs(vR - .42)) vR = v; }
    S.v = { v1, v2, v3: vR, b };
    S.cube = mesh(box(.09, .09, .09), mat(PAL.accent), 0, 0, 0, sur);
    const o = P.en(S.sObs / L); S.obs = v3(o.p.x, .045, o.p.z); S.cubeRepos = v3(-1.2, .045, .54);

    // ---- élèves (carnations, coiffures et genres variés)
    S.A = eleve({ parent: scene, ...casting(0) });
    S.B = eleve({ parent: scene, ...casting(1) });
    S.C = eleve({ parent: scene, ...casting(2) });
    S.D = eleve({ parent: scene, ...casting(3) });
    // B est assise au portable
    scene.updateMatrixWorld(true);
    const n = S.pc.normale(); const pcW = toW(S.pc.root);
    S.Bpos = pcW.clone().addScaledVector(n, .6); S.Bry = Math.atan2(-n.x, -n.z);
    tabouret({ parent: scene, x: S.Bpos.x + n.x * .04, z: S.Bpos.z + n.z * .04 });
    const rang = T.z - T.d / 2 - .25;
    S.base = { A: { x: -1.42, z: -.62, ry: -.62 }, C: { x: T.x - .42, z: rang, ry: .08 }, D: { x: T.x + .34, z: rang, ry: -.12 } };
    S.bordZ = T.z - T.d / 2 + .06;
    S.meet = v3(T.x - .04, 1.92, rang + .04);

    // ---- bulles, pastilles, éclats
    S.bulles = [
      { el: S.A, b: bulle(scene, 'ampoule'), t0: .8, t1: 2.9, dx: .28 },
      { el: S.B, b: bulle(scene, 'code'), t0: 1.9, t1: 4.0, dx: .26 },
      { el: S.D, b: bulle(scene, 'engrenage'), t0: 2.9, t1: 4.8, dx: .27 },
      { el: S.B, b: bulle(scene, 'ampoule'), t0: 7.2, t1: 9.3, dx: .34, dy: .2 },
      { el: S.A, b: bulle(scene, 'eclair'), t0: 16.6, t1: 19.4, dx: .34, dy: .12 }, // plan bas : bulle plus basse (pas coupée)
      { el: S.C, b: bulle(scene, 'question'), t0: 26.6, t1: 28.4, dx: .27 },
    ];
    S.oups = pastille(scene, 'Oups…', { ok: false, largeur: .62 });
    S.ok = pastille(scene, 'Ça marche !');
    S.stop = pastille(scene, 'Obstacle : stop !', { largeur: .9 });
    S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- plans de caméra
    S.plans = {
      large: { pos: [3.3, 3.15, 6.35], look: [.05, .5, -.6] },
      large2: { pos: [3.15, 3.05, 6.1], look: [.05, .52, -.6] },
      virage: { pos: [.2, 2.35, 3.0], look: [.9, .72, -.45] },
      virage2: { pos: [.35, 2.25, 2.85], look: [.95, .72, -.45] },
      pc: { pos: [3.4, 2.3, 2.95], look: [1.55, .98, -.6] },
      pc2: { pos: [3.25, 2.25, 2.8], look: [1.55, .98, -.6] },
      moyen: { pos: [2.3, 2.6, 4.7], look: [.3, .72, -.7] },
      moyen2: { pos: [2.1, 2.5, 4.4], look: [.3, .76, -.7] },
      suivi: { pos: [0, 1.5, 2], look: [0, .8, 0] }, // recalculé à chaque image (suit le robot)
      face: { pos: [.2, 3.0, 6.3], look: [.1, .62, -.6] },
      face2: { pos: [-.3, 2.9, 6.0], look: [.1, .64, -.6] },
      obst: { pos: [.4, 2.35, 4.5], look: [-.5, .82, -.5] },
      obst2: { pos: [.25, 2.3, 4.25], look: [-.5, .84, -.5] },
    };

    // ---- calque de texte
    const std = ctx.ov.standard('Ensemble, on va <em>plus loin</em>', ['Projet en équipe', '<b>12 h</b> en 1<sup>re</sup>', '<b>48 h</b> en Terminale']);
    std.sous.css({ fontSize: '48px' }); // lisibilité à 5 m (correctif R1) : surcharge locale, le kit n'est pas modifié
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, C, D, T, robot: R, piste: P, plans } = S; const L = P.longueur; const { v1, v2, v3: vv3, b } = S.v;
    const camera = ctx.camera;

    // ================= robot : position sur la piste
    let pos, cap, vit, perdu = 0, dist;
    if (t < 9.5) { // 1er essai : suit la ligne, rate le virage (tout droit), puis marche arrière
      let d; const x = t - 5, tau = 1.2;
      if (t < 5) d = S.sM + v1 * x; else d = S.sM + v1 * (Math.min(x, tau) - Math.min(x, tau) ** 2 / (2 * tau));
      if (t >= 7.3) d = lerp(S.sM + v1 * tau / 2, S.sR, sstep(7.3, 9.1, t)); // marche arrière jusqu'au départ du 2e essai
      dist = d; vit = t < 5 ? 1 : t < 6.2 ? 1 - (t - 5) / 1.2 : (t > 7.3 && t < 9.1 ? .6 : 0);
      const m = P.en(S.sM / L);
      if (d <= S.sM) { const e = P.en(d / L); pos = e.p; cap = e.cap; }
      else { pos = m.p.clone().addScaledVector(m.tg, d - S.sM); cap = m.cap; perdu = 1; }
      // il « cherche » la ligne : petit balayage du cap une fois arrêté
      cap += perdu * Math.sin((t - 5.6) * 7) * .16 * pulse(t, 5.6, 5.9, 6.9, 7.3);
    } else { // 2e essai et suite : suit toute la piste ; freine devant l'obstacle ; repart à la fin
      dist = S.sR + v2 * rampe(t - 9.8, .6) + (vv3 - v2) * rampe(t - 15, 1) - vv3 * rampe(t - S.tb, b) + vv3 * rampe(t - 32.6, .8);
      const e = P.en(dist / L), e2 = P.en((dist + .06) / L); pos = e.p; cap = e2.cap;
      vit = clamp(sstep(9.8, 10.4, t) - sstep(S.tb, S.tb + b, t) + sstep(32.6, 33.4, t));
    }
    R.root.position.set(pos.x, 0, pos.z); R.root.rotation.y = cap; R.rouler(dist); R.osciller(t, vit);
    const robW = toW(S.sur, pos.x, .1, pos.z);
    // capteurs de ligne : celui du milieu voit la ligne ; aucun quand il est perdu
    const tStop = S.tb + b;
    R.capteurs(1, perdu ? -1 : (Math.sin(t * 9) > .6 ? 0 : Math.sin(t * 7 + 1) > .7 ? 2 : 1));
    // LED : bleu clignotant en route, rouge perdu, vert réussite, orange obstacle
    const okK = pulse(t, 12.2, 12.4, 14.8, 15.4), stopK = pulse(t, tStop - .1, tStop + .1, 32.4, 32.8), perduK = pulse(t, 5.5, 5.7, 7.2, 7.5);
    if (perduK > .3) R.led(.5 + .5 * Math.sin(t * 14), COMMUN.rouge);
    else if (okK > .2) R.led(okK, COMMUN.vertLed);
    else if (stopK > .2) R.led(stopK, PAL.accent);
    else R.led(vit * (Math.sin(TAU * t * 2) > 0 ? .9 : .25), 0x4f9dff);
    R.ondes(t, pulse(t, S.tb - 2.2, S.tb - 1.6, tStop + .6, tStop + 1.4)); // ultrasons à l'approche de l'obstacle

    // ================= écran du portable : code → erreur → corrigé → CAO de la suite
    if (t < 15.6) S.pc.draw(t, { avance: t < 7 ? .45 + .05 * t : 1, erreur: pulse(t, 5.4, 5.8, 8.4, 8.6), ok: sstep(8.5, 8.9, t) }, ecranCode);
    else S.pc.draw(t, {}, ecranCAO);

    // ================= A : au tableau, puis rejoint la table
    const joie1 = pulse(t, 12.3, 12.7, 14.6, 15.4), joie2 = pulse(t, tStop + .2, tStop + .6, 31.6, 32.4);
    const joie = Math.max(joie1, joie2);
    const bPt = S.board.point(-.5 + .25 * Math.sin(t * 1.5) * pulse(t, 1.2, 1.8, 3.8, 4.4), .28 + .12 * Math.cos(t * 3), .14);
    const equipe = v3(T.x, 1.5, T.z - .9);
    A.pose(t, S.base.A);
    const mA = { de: [S.base.A.x, S.base.A.z], a: [-1.3, -.08], t0: 21.6, t1: 23.6, ryDebut: S.base.A.ry, ryFin: 1.35 };
    if (t > 21.6) A.marcher(t, mA);
    const aTab = pulse(t, .5, 1.1, 4.3, 4.95) + pulse(t, 16.4, 17, 19.2, 19.9);
    A.pencher(.3 * pulse(t, 25.4, 26, 27.1, 27.7));
    // obstacle : A prend le cube au coin de la table, le pose sur la piste, puis le retire (calculé ICI : dépend du buste de A à CETTE image)
    const posé = sstep(26.2, 27.0, t), retire = sstep(31.7, 32.4, t);
    const tenu = S.sur.worldToLocal(toW(A.spine, -.16, .3, .36));
    const cube = vlerp(S.cubeRepos, S.obs, posé); cube.y += Math.sin(posé * Math.PI) * .14; cube.lerp(tenu, retire);
    S.cube.position.copy(cube); S.cube.rotation.y = .3 + posé * .5;
    const cubeW = S.cubeW = toW(S.sur, cube.x, cube.y + .07, cube.z);
    A.pointer('d', bPt, aTab).hanche('g', 1 - joie).poing('d', joie).poing('g', joie2, .9);
    A.main('d', cubeW, pulse(t, 25.5, 26.1, 27.1, 27.6) + sstep(31.3, 31.7, t));
    A.regarder(robW).regarder(cubeW, pulse(t, 25.4, 25.9, 27, 27.5)).regarder(equipe, pulse(t, 1.8, 2.25, 4.3, 4.9)).regarder(bPt, pulse(t, .4, .85, 1.7, 2.15) + pulse(t, 16.3, 16.8, 18, 18.6));
    A.sauter(Math.sin(prog(t, tStop + .5, tStop + 1.0) * Math.PI)); A.sourire(joie).fin();

    // ================= B : tape, lève les yeux quand ça rate, corrige, applaudit
    const tape = 1 - Math.max(pulse(t, 5.2, 5.6, 6.6, 7.0), pulse(t, 9.5, 9.9, 15.2, 15.8), pulse(t, 26.5, 27.2, 36, 37));
    B.pose(t, { x: S.Bpos.x, z: S.Bpos.z, ry: S.Bry - .35 * (1 - tape), calme: .3 }); B.asseoir(.6); B.pencher(.2 * tape + .02);
    B.taper(S.pc, t * (t > 6.8 && t < 9.4 ? 1.6 : 1), tape); B.regarder(robW, 1 - tape);
    const genoux = sstep(26.5, 27.2, t); B.main('d', toW(B.spine, -.12, .02, .3), genoux).main('g', toW(B.spine, .12, .02, .3), genoux);
    const clapB = Math.max(joie1, joie2); if (clapB > 0) B.applaudir(t, clapB);
    B.sourire(Math.max(joie, sstep(8.5, 9, t) * (1 - sstep(10, 11, t)))).fin();

    // ================= C et D : derrière la table
    const hf = pulse(t, 12.7, 13.05, 14.45, 14.85); // tope-là (tenu jusqu'à 14 s : visible avant la coupe 90 s)
    const hop = Math.sin(prog(t, 12.95, 13.45) * Math.PI);
    const recul = pulse(t, 5.3, 5.7, 6.8, 7.4);    // surprise quand le robot se perd
    // C
    C.pose(t, { ...S.base.C, ry: S.base.C.ry + .42 * hf }); C.pencher(.2 * (1 - hf) - .14 * recul + .02);
    C.main('d', v3(S.base.C.x - .2, T.top + .03, S.bordZ)).main('g', v3(S.base.C.x + .2, T.top + .03, S.bordZ));
    C.main('g', toW(C.spine, .12, .5, .2), recul);                               // main devant la bouche : « oh ! »
    C.topeLa('g', S.meet.clone().add(v3(-.035, 0, 0)), hf);
    if (joie2 > 0) C.poing('g', joie2);
    C.regarder(robW).regarder(S.meet, hf).regarder(S.cubeW, pulse(t, 25.5, 26, 27, 27.6));
    C.sauter(hop).sauter(Math.sin(prog(t, tStop + .6, tStop + 1.1) * Math.PI)); C.sourire(joie).fin();
    // D
    const dPt = pulse(t, 2.3, 2.8, 3.9, 4.5) + pulse(t, 10.6, 11, 11.9, 12.4) + pulse(t, S.tb - 1.2, S.tb - .7, tStop, tStop + .5);
    D.pose(t, { ...S.base.D, ry: S.base.D.ry - .42 * hf }); D.pencher(.2 * (1 - hf) + .02);
    D.main('g', v3(S.base.D.x + .2, T.top + .03, S.bordZ)).main('d', v3(S.base.D.x - .2, T.top + .03, S.bordZ));
    D.pointer('d', robW.clone().add(v3(0, .1, 0)), dPt).topeLa('d', S.meet.clone().add(v3(.035, 0, 0)), hf);
    D.main('g', toW(D.spine, .18, .62, .16), recul);                             // main sur la tête : « aïe »
    if (joie2 > 0) D.poing('g', joie2).poing('d', joie2 * (1 - clamp(dPt)), .95);
    D.regarder(robW).regarder(S.meet, hf); if (t > 8.6 && t < 9.6) D.hocher(t, pulse(t, 8.6, 8.8, 9.3, 9.6));
    D.sauter(hop * .9).sauter(Math.sin(prog(t, tStop + .4, tStop + .9) * Math.PI)); D.sourire(joie).fin();

    // ================= caméra
    plans.suivi.look = [robW.x * .6 + .2, 1.05, -.6]; plans.suivi.pos = [robW.x * .45 + .45, 1.6, 3.2];
    camShots(camera, t, [[0, plans.large], [4.5, plans.large2], [5.35, plans.virage], [6.9, plans.virage2], [7.7, plans.pc], [9.3, plans.pc2], [10.2, plans.moyen], [15.2, plans.moyen2],
      [16.2, plans.suivi], [20.6, plans.suivi], [21.6, plans.face], [25.4, plans.face2], [26.4, plans.obst], [31.4, plans.obst2], [32.8, plans.large2], [36, plans.large]]);
    camDrift(camera, t, .02);

    // ================= bulles et pastilles (après la caméra : elles lui font face)
    S.bulles.forEach(q => q.b.montrer(t, q.t0, q.t1, q.el.tete(), camera, { dx: q.dx, dy: q.dy ?? .5 }));
    S.oups.montrer(t, 5.5, 7.2, robW, camera, { dx: -.42, dy: .3 });
    S.ok.montrer(t, 12.2, 15.3, robW, camera, { dx: -.5, dy: .3 });
    S.stop.montrer(t, tStop, 32.4, robW, camera, { dx: .78, dy: .02 });
    S.eclat.jouer(t, 13.1, S.meet.clone().add(v3(0, .03, .05)), .75);
    S.eclat2.jouer(t, tStop + .15, robW.clone().add(v3(0, .12, 0)), .6);

    // ================= texte
    ctx.ov.intro(t);
  },
};
