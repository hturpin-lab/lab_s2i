// SI · S3 « Imaginer · Modéliser · Simuler · Prototyper » — 30 s (5 min) · 20 s (3 min) · 10 s (90 s)
// Quatre îlots alignés, un·e élève par étape ; la même pièce (une équerre) passe de l'une à l'autre.
// Découpage :
//   0 – 10 s   1er passage, rapide (un plan par étape, la caméra glisse d'îlot en îlot ; le mot du titre s'allume) :
//              croquis au tableau (0–2,4) → modèle 3D qui tourne (2,4–4,8) → courbe de simulation (4,8–7,2)
//              → l'imprimante sort la pièce, l'élève la brandit (7,2–10)                ← coupe 90 s à 10 s
//  10 – 20    2e passage, l'itération : test de la pièce… « Crac ! » ; la simulation montre pourquoi (« NON ») ;
//              on ajoute une nervure au modèle ; nouvelle simulation « OK » ; on réimprime ; « Ça tient ! »  ← coupe 3 min
//  20 – 30,6  plan large qui s'élève : la boucle continue (impulsions le long du chemin), tout le monde à son poste
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, smoother, v3, toW, mat, mesh, box, group, glow, makeStage, camShots, camDrift, noShadow } from '../kit/core.js';
import { PAL, COMMUN, hex, rgba } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { table, tableau, fondTableau, portable, imprimante3D, ecranCAO, tabouret } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { equerre, moniteur, ecranSimu, flux, fluxTex, fluxMat, socleHolo } from '../kit/extra/s123_blueprint.js';

const X = [-3.6, -1.2, 1.2, 3.6];           // abscisses des 4 îlots
const MOTS = ['Imaginer', 'Modéliser', 'Simuler', 'Prototyper'];
const EP = 1.2;                              // échelle des équerres imprimées

// ---- croquis du tableau : traits (coordonnées canvas 1400×800), dessinés progressivement
const TRAITS = [
  { c: 'p', w: 10, pts: [[380, 600], [760, 680], [1010, 560], [630, 480], [380, 600]] },            // semelle
  { c: 'p', w: 10, pts: [[630, 480], [630, 210], [1010, 290], [1010, 560]] },                       // aile
  { c: 'p', w: 7, pts: [[380, 600], [380, 632], [760, 712], [1010, 592], [1010, 560]] },           // épaisseur
  { c: 'v', w: 6, pts: [[520, 590], [548, 576], [576, 590], [548, 604], [520, 590]] },             // trous
  { c: 'v', w: 6, pts: [[780, 580], [808, 566], [836, 580], [808, 594], [780, 580]] },
  { c: 'a', w: 10, pts: [[820, 60], [820, 200]] }, { c: 'a', w: 10, pts: [[796, 170], [820, 204], [844, 170]] }, // force F
  { c: 'v', w: 3, pts: [[300, 600], [300, 720]] }, { c: 'v', w: 3, pts: [[300, 720], [700, 790]] },  // cote
];
const NERVURE = { c: 'a', w: 10, pts: [[820, 250], [820, 520], [930, 560], [820, 250]] };
function croquis(g, w, h, p, pn) {
  fondTableau(g, w, h, 'IDÉE : une équerre');
  g.lineCap = 'round'; g.lineJoin = 'round';
  const col = { p: hex(PAL.primaire), v: hex(PAL.vif), a: hex(PAL.accent) };
  const tous = TRAITS.reduce((s, q) => s + q.pts.length - 1, 0); let reste = p * tous; let stylo = null;
  const trace = (q, n) => { g.strokeStyle = col[q.c]; g.lineWidth = q.w; g.beginPath(); g.moveTo(...q.pts[0]); let last = q.pts[0];
    for (let i = 1; i < q.pts.length && n > 0; i++) { const a = q.pts[i - 1], b = q.pts[i]; const f = Math.min(1, n); last = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; g.lineTo(...last); n -= 1; } g.stroke(); return last; };
  for (const q of TRAITS) { if (reste <= 0) break; stylo = trace(q, reste); reste -= q.pts.length - 1; }
  if (p > .8) { g.fillStyle = hex(PAL.accent); g.font = '800 60px Inter, system-ui, sans-serif'; g.globalAlpha = sstep(.8, 1, p); g.fillText('F', 860, 140); g.globalAlpha = 1; }
  if (pn > 0) { stylo = trace(NERVURE, pn * 3); if (pn > .9) { g.fillStyle = hex(PAL.accent); g.font = '700 44px Inter, system-ui, sans-serif'; g.fillText('+ nervure', 960, 430); } }
  return stylo;
}

export default {
  id: 'S3',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [12, 30], ombre: { aire: 4.8, cible: [0, .8, -.8] }, soleil: [2.5, 8, 5] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 14 });

    // ---- chemin lumineux au sol qui relie les 4 îlots
    S.texC = fluxTex(PAL.accent); S.matC = fluxMat(S.texC); S.matC.opacity = .9;
    S.chemin = flux(scene, [[-4.3, .03, .25], [-2.4, .03, .38], [0, .03, .25], [2.4, .03, .38], [4.3, .03, .25]], .028, S.matC, 60);
    S.courbe = S.chemin.userData.courbe;
    S.billes = [0, 1, 2].map(() => { const g = glow(PAL.accentClair, .5, scene); g.renderOrder = 12; return g; });
    [0, 1, 2, 3].forEach(i => { const d = mesh(new THREE.CylinderGeometry(.5, .5, .012, 32), mat(PAL.meubleFonce, { flatShading: false }), X[i], .006, -.75, scene); d.castShadow = false; });

    // ---- 1. IMAGINER : tableau
    S.croquisCle = null;
    S.board = tableau({ parent: scene, x: X[0] - .15, z: -1.25, ry: .32, w: 1.55, h: .9, hauteur: 1.45, dessin: (g, w, h) => croquis(g, w, h, 0, 0) });
    // ---- 2. MODÉLISER : table, portable, hologramme qui tourne
    table({ parent: scene, x: X[1], z: -.85, w: 1.2, d: .7 });
    S.pc = portable({ parent: scene, x: X[1] + .15, y: .78, z: -.95, ry: Math.PI, ecran: ecranCAO }); S.pc.draw(1.5, {}, ecranCAO);
    S.socleM = socleHolo({ parent: scene, x: X[1] - .35, y: .78, z: -.72, r: .2, hCone: .45 });
    S.holo = equerre({ holo: true, parent: scene, echelle: 2.7 });
    // ---- 3. SIMULER : grand moniteur
    S.mon = moniteur({ parent: scene, x: X[2] + .15, z: -1.25, ry: -.12, w: 1.25, h: .78, hauteur: 1.32 });
    // ---- 4. PROTOTYPER : table + imprimante
    table({ parent: scene, x: X[3], z: -.85, w: 1.4, d: .75 });
    S.imp = imprimante3D({ parent: scene, x: X[3] - .32, y: .78, z: -.95, echelle: 1.7 }); S.imp.piece.visible = false;
    S.v1 = equerre({ parent: scene, echelle: EP, trous: false }); S.v2 = equerre({ parent: scene, echelle: EP, trous: false, nervure: true });
    S.TS1 = v3(X[3] + .28, .78, -.62); S.TS2 = v3(X[3] + .5, .78, -.88);

    // ---- élèves (un·e par étape)
    S.A = eleve({ parent: scene, peau: 'caramel', cheveux: 'noir', coiffure: 'chignon', fille: true, haut: PAL.habits[0], bas: PAL.pantalons[3], chaussures: PAL.clair });
    S.B = eleve({ parent: scene, peau: 'clair', cheveux: 'chatain', coiffure: 'frange', lunettes: true, haut: PAL.habits[4], bas: PAL.pantalons[1], chaussures: PAL.primaire });
    S.C = eleve({ parent: scene, peau: 'brun', cheveux: 'brunFonce', coiffure: 'tresses', fille: true, haut: PAL.habits[2], bas: PAL.pantalons[0], chaussures: PAL.clair, manchesCourtes: true });
    S.Dd = eleve({ parent: scene, peau: 'ebene', cheveux: 'noir', coiffure: 'court', haut: PAL.habits[6], bas: PAL.pantalons[2], chaussures: PAL.clair, bande: PAL.primaire });
    S.pos = { A: { x: X[0] + .68, z: -.75, ry: -1.75 }, B: { x: X[1] + .2, z: -1.55, ry: -.1 }, C: { x: X[2] - .62, z: -.75, ry: .75 }, D: { x: X[3] + .82, z: -.42, ry: -1.35 } };

    // ---- bulles, pastilles, éclats
    S.idee = bulle(scene, 'ampoule'); S.idee2 = bulle(scene, 'ampoule'); S.oh = bulle(scene, 'exclamation');
    S.crac = pastille(scene, 'Crac !', { ok: false, largeur: .62 });
    S.tient = pastille(scene, 'Ça tient !'); S.eclat = eclat(scene); S.eclat2 = eclat(scene); S.eclat3 = eclat(scene);

    // ---- plans : un par îlot + large
    const P = (x, z = 0) => ({ pos: [x + .2, 1.72, 2.55 + z], look: [x - .02, 1.12, -.9] });
    S.plans = {
      I: P(X[0] + .1), I2: P(X[0] + .2, -.25), M: P(X[1]), M2: P(X[1] + .1, -.25), Sm: P(X[2] + .3), Sm2: P(X[2] + .36, -.25),
      Pr: { pos: [X[3] + .3, 1.78, 3.0], look: [X[3] + .22, 1.12, -.8] }, Pr2: { pos: [X[3] + .2, 1.76, 2.85], look: [X[3] + .22, 1.13, -.8] },
      Pt: { pos: [X[3] - .1, 1.72, 2.85], look: [X[3] + .3, 1.1, -.7] },
      L: { pos: [.25, 2.7, 8.9], look: [.25, 1.0, -.8], fov: 34 }, L2: { pos: [.9, 3.2, 8.6], look: [.3, .95, -.8], fov: 34 },
    };

    // ---- texte : titre aux mots allumables + étiquettes d'étape
    const std = ctx.ov.standard(MOTS.map((m, i) => `<span class="s3m">${m}</span>`).join(' · '), null, { lignesMax: 1 });
    S.mots = [...std.titre.el.querySelectorAll('.s3m')];
    S.etq = MOTS.map((m, i) => ctx.ov.etiquette(`${i + 1} · ${m}`, 'accent').css({ fontSize: '40px', padding: '10px 26px' }));
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, C, Dd: D, plans } = S; const camera = ctx.camera;

    // ================= étape active (titre + étiquettes)
    const actif = t < 2.4 ? 0 : t < 4.8 ? 1 : t < 7.2 ? 2 : t < 11.4 ? 3 : t < 13.0 ? 2 : t < 14.8 ? 1 : t < 16.0 ? 2 : t < 20.2 ? 3 : -1;
    S.mots.forEach((el, i) => { const on = actif === i || actif === -1; const c = on ? PAL.css.accent : PAL.css.texte; if (el.style.color !== c) el.style.color = c; });

    // ================= 1. croquis (redessiné seulement quand il change : clé déterministe)
    const p1 = prog(t, .1, 1.9), pn = prog(t, 21.0, 22.6);
    const cle = `${Math.round(p1 * 60)}|${Math.round(pn * 30)}`;
    if (cle !== S.croquisCle) { S.croquisCle = cle; const g = S.board.tex.userData.ctx; S.stylo = croquis(g, 1400, 800, Math.round(p1 * 60) / 60, Math.round(pn * 30) / 30); S.board.tex.needsUpdate = true; }
    const st = S.stylo || [630, 480]; const stylo = S.board.point(st[0] / 700 - 1, 1 - st[1] / 400, .12);

    // ================= 2. hologramme
    const kh = pop(t, 2.45, .6); const H = S.holo;
    H.root.visible = kh > .001; H.root.scale.setScalar(2.7 * Math.max(.001, kh));
    H.root.position.set(X[1] - .35, 1.38 + Math.sin(t * 1.4) * .03, -.75); H.root.rotation.set(.18, t * .8 + .6, 0);
    H.nervureK(backOut(prog(t, 13.5, 14.1)));
    const alerteH = pulse(t, 12.2, 12.5, 13.4, 13.7);
    H.mat.color.setHex(PAL.vif).lerp(new THREE.Color(COMMUN.rouge), alerteH * (.6 + .4 * Math.sin(t * 12))); H.mat.emissive.copy(H.mat.color);
    S.socleM.allumer(sstep(2.3, 2.7, t));
    const holoW = H.root.position.clone();

    // ================= 3. simulation
    let sim;
    if (t < 11.4) sim = { version: 1, courbe: .7 * prog(t, 5.0, 6.6), verdict: 0 };
    else if (t < 14.8) sim = { version: 1, courbe: prog(t, 11.6, 12.3), verdict: sstep(12.3, 12.6, t) };
    else sim = { version: 2, courbe: prog(t, 15.0, 15.7), verdict: sstep(15.7, 16.0, t), fantome: 1 };
    S.mon.draw(ecranSimu, t, sim, `${sim.version}|${Math.round(sim.courbe * 40)}|${Math.round(sim.verdict * 10)}|${sim.fantome || 0}`);

    // ================= 4. impression + pièces v1 / v2
    const imp1 = prog(t, 7.4, 8.7), imp2 = prog(t, 16.1, 17.5);
    const impK = t < 12 ? imp1 : imp2; S.imp.imprimer(t < 8.75 || (t > 16 && t < 17.55) ? impK : 1, t);
    S.imp.root.updateMatrixWorld(true); const PB = toW(S.imp.pieceG);
    const UP = v3(X[3] + .42, 1.5, -.12);
    const arc = (a, b, u, h = .2) => { const p = a.clone().lerp(b, smoother(u)); p.y += Math.sin(smoother(u) * Math.PI) * h; return p; };
    // v1
    let p1p, s1 = 1; const v1 = S.v1;
    if (t < 8.8) { p1p = PB; s1 = imp1; } else if (t < 9.3) p1p = arc(PB, UP, prog(t, 8.8, 9.3)); else if (t < 10.0) p1p = UP.clone().add(v3(0, Math.sin((t - 9.3) * 9) * .02, 0)); else p1p = arc(UP, S.TS1, prog(t, 10.0, 10.45), .05);
    v1.root.visible = t >= 7.45; v1.root.position.copy(p1p); v1.root.scale.set(EP, EP * Math.max(.02, s1), EP); v1.root.rotation.y = t < 8.8 ? 0 : .35 * pulse(t, 9.0, 9.4, 9.9, 10.3) + .1;
    const appui1 = pulse(t, 10.5, 10.85, 11.6, 12.0), casse = sstep(10.85, 11.1, t);
    v1.aile.rotation.x = -.2 * appui1 * (1 - casse) - 1.42 * casse + Math.sin(prog(t, 11.1, 11.6) * Math.PI * 3) * .08 * (1 - prog(t, 11.1, 11.6)) * casse;
    // v2
    let p2p, s2 = 1; const v2 = S.v2;
    if (t < 17.6) { p2p = PB; s2 = imp2; } else if (t < 18.1) p2p = arc(PB, S.TS2, prog(t, 17.6, 18.1)); else if (t < 19.4) p2p = S.TS2.clone(); else p2p = arc(S.TS2, UP, prog(t, 19.4, 19.9), .1).add(v3(0, Math.sin(Math.max(0, t - 19.9) * 2.2) * .015, 0));
    v2.root.visible = t >= 16.15; v2.root.position.copy(p2p); v2.root.scale.set(EP, EP * Math.max(.02, s2), EP); v2.root.rotation.y = t > 19.6 ? .3 + .2 * Math.sin(t * .8) : 0;
    const appui2 = pulse(t, 18.3, 18.65, 19.0, 19.35); v2.aile.rotation.x = -.03 * appui2;
    S.v1W = toW(v1.aile, 0, .12, 0); S.v2W = toW(v2.aile, 0, .12, 0);

    // ================= chemin : défilement + billes entre les étapes
    S.texC.offset.x = -t * .6;
    const passages = [[2.0, 2.6, 0, 1], [4.4, 5.0, 1, 2], [6.8, 7.4, 2, 3]];
    const uDe = (i) => clamp((X[i] + 4.3) / 8.6);
    S.billes.forEach((b, j) => { let u = -1;
      const [a, c, i0, i1] = passages[j]; if (t > a && t < c) u = lerp(uDe(i0), uDe(i1), smoother(prog(t, a, c)));
      if (t > 20.5) u = ((t - 20.5) * .09 + j / 3) % 1;
      b.visible = u >= 0; if (u >= 0) { b.position.copy(S.courbe.getPointAt(u)); b.position.y += .08; b.material.opacity = .95; b.scale.setScalar(.45 + .1 * Math.sin(t * 8 + j)); } });

    // ================= élèves
    const fete1 = pulse(t, 9.3, 9.6, 10.0, 10.4), fete2 = pulse(t, 18.9, 19.3, 20.4, 21);
    const recul = pulse(t, 10.95, 11.15, 11.7, 12.1);
    // A : dessine
    A.pose(t, S.pos.A); A.pencher(.05);
    const dessine = pulse(t, 0, .1, 1.9, 2.3) + pulse(t, 20.8, 21.1, 22.6, 23);
    A.main('d', stylo, dessine).hanche('g', 1 - clamp(fete2 + recul));
    A.regarder(stylo, dessine).regarder(S.v1W, pulse(t, 10.6, 11, 11.9, 12.3));
    A.main('g', toW(A.spine, .12, .5, .2), recul).applaudir(t, fete2 * .8).sourire(clamp(.3 + fete2 + sstep(1.2, 1.8, t) * .4)).fin();
    // B : modélise (tape, montre l'hologramme, ajoute la nervure)
    const tapeB = pulse(t, 2.2, 2.5, 3.9, 4.2) + pulse(t, 13.0, 13.3, 13.5, 13.8);
    B.pose(t, S.pos.B); B.pencher(.12 * tapeB + .03); B.taper(S.pc, t, tapeB);
    B.pointer('g', holoW, pulse(t, 3.9, 4.25, 4.9, 5.3)).main('d', holoW.clone().add(v3(.05, .1, 0)), pulse(t, 13.75, 14.0, 14.5, 14.8)).main('d', holoW.clone().add(v3(.1, .05, .05)), pulse(t, 23.5, 24, 26.5, 27));
    B.poing('g', fete2).poing('d', fete2 * .5 + fete1, .9);
    B.regarder(holoW, sstep(2.6, 3.0, t) * (1 - tapeB * .6)).regarder(S.v1W, pulse(t, 10.6, 11, 11.9, 12.3));
    if (t > 4.3 && t < 4.9) B.hocher(t, pulse(t, 4.3, 4.4, 4.8, 4.9));
    B.sourire(clamp(.35 + fete2 + fete1 + pulse(t, 14, 14.3, 15, 15.5))).fin();
    // C : simulation (montre l'écran)
    const ecranPt = S.mon.point(.25, .1, .15);
    C.pose(t, S.pos.C); C.pencher(.04);
    C.pointer('d', ecranPt, pulse(t, 5.6, 6.0, 6.9, 7.3) + pulse(t, 12.4, 12.7, 13.2, 13.6) + pulse(t, 15.6, 15.9, 16.4, 16.8)).hanche('g', 1 - clamp(fete2));
    C.applaudir(t, fete2).regarder(ecranPt).regarder(S.v1W, pulse(t, 10.7, 11.0, 11.4, 11.7));
    C.sourire(clamp(.3 + fete2 + pulse(t, 15.8, 16.1, 16.8, 17.2))).fin();
    // D : imprime, brandit, teste
    D.pose(t, S.pos.D);
    const appui = Math.max(appui1, appui2);
    D.pencher(.32 * appui + .14 * pulse(t, 8.6, 8.9, 9.1, 9.3) + .14 * pulse(t, 17.4, 17.7, 17.9, 18.1));
    const porte1 = pulse(t, 8.55, 8.8, 10.4, 10.6), porte2 = pulse(t, 17.35, 17.6, 18.05, 18.3) + sstep(19.15, 19.4, t);
    D.main('d', p1p.clone().add(v3(.05, .12, .08)), porte1).main('d', p2p.clone().add(v3(.05, .12, .08)), porte2);
    D.main('d', S.v1W.clone().add(v3(0, .04, .04)), appui1).main('d', S.v2W.clone().add(v3(0, .04, .04)), appui2);
    D.main('g', toW(D.spine, .14, .62, .16), recul).poing('g', fete1 + fete2 * .9);
    D.regarder(PB, pulse(t, 7.2, 7.5, 8.7, 9)).regarder(p1p, pulse(t, 8.7, 9.0, 10.5, 10.8)).regarder(S.v1W, pulse(t, 10.5, 10.8, 11.8, 12.1)).regarder(PB, pulse(t, 16.0, 16.3, 17.6, 17.9))
      .regarder(S.v2W, pulse(t, 17.9, 18.2, 19.2, 19.5)).regarder(p2p, pulse(t, 19.4, 19.8, 40, 41));
    if (t > 19.9) D.regarder(camera.position, .5);
    D.sauter(Math.sin(prog(t, 9.35, 9.8) * Math.PI)).sauter(Math.sin(prog(t, 19.1, 19.6) * Math.PI));
    D.sourire(clamp(.3 + fete1 + fete2 + sstep(19.4, 20, t) * .5 - recul * .3)).fin();

    // ================= caméra
    camShots(camera, t, [[0, plans.I], [2.1, plans.I2], [2.5, plans.M], [4.5, plans.M2], [4.9, plans.Sm], [6.9, plans.Sm2], [7.3, plans.Pr], [9.95, plans.Pr2], [10.25, plans.Pt], [11.3, plans.Pt],
      [11.65, plans.Sm], [12.9, plans.Sm2], [13.2, plans.M], [14.7, plans.M2], [15.05, plans.Sm], [15.95, plans.Sm2], [16.3, plans.Pr], [18.1, plans.Pr2], [18.3, plans.Pt], [20.1, plans.Pt], [21.2, plans.L], [31, plans.L2]]);
    camDrift(camera, t, .015);

    // ================= étiquettes d'étape, bulles, pastilles
    const fen = [[.15, 2.5], [2.5, 4.9], [4.9, 7.3], [7.3, 11.35]], fen2 = [[0, 0], [13.2, 14.8], [11.6, 13.0], [16.2, 20.2]];
    S.etq.forEach((e, i) => { const k = pulse(t, fen[i][0], fen[i][0] + .3, fen[i][1] - .25, fen[i][1]) + pulse(t, fen2[i][0], fen2[i][0] + .3, fen2[i][1] - .25, fen2[i][1]) + (i === 2 ? pulse(t, 15.05, 15.35, 15.85, 16.1) : 0) + sstep(21.3 + i * .25, 21.7 + i * .25, t);
      e.suivre(v3(X[i], 1.92, -.8), camera, clamp(k), { ech: .75 + .25 * backOut(prog(t, fen[i][0], fen[i][0] + .4)) }); });
    S.idee.montrer(t, .3, 2.2, A.tete(), camera, { dx: .34, dy: .02 });
    S.idee2.montrer(t, 13.0, 14.6, B.tete(), camera, { dx: .36, dy: -.02 });
    S.oh.montrer(t, 11.1, 12.3, C.tete(), camera, { dx: -.3, dy: .3 });
    S.crac.montrer(t, 10.9, 11.7, S.TS1.clone().add(v3(-.25, .3, .1)), camera, { dx: -.5, dy: .12 });
    S.tient.montrer(t, 18.7, 20.6, S.TS2.clone().add(v3(-.25, .3, .1)), camera, { dx: -.55, dy: .12 });
    S.eclat.jouer(t, 10.9, S.v1W, .6); S.eclat2.jouer(t, 9.3, UP, .8); S.eclat3.jouer(t, 18.8, S.v2W, .7);
    ctx.ov.intro(t);
  },
};
