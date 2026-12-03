// STI2D · T7 « Des métiers d'avenir » — 45 s (5 min) · 30 s (3 min) · 15 s (90 s)
// Quatre îlots, un par spécialité, chacun avec un·e professionnel·le en tenue et sa mini-saynète :
//   AC   conductrice de travaux (casque, gilet) : grue, immeuble qui monte, théodolite
//   EE   technicien énergies renouvelables (casque, gilet) : pose d'un panneau solaire, éolienne
//   ITEC dessinatrice-projeteuse : CAO sur le portable, imprimante 3D
//   SIN  développeur (casque audio) : code, baie réseau, carte électronique
// Découpage :
//   0 –  9,8  plan large : les 4 îlots, en-têtes AC/EE/ITEC/SIN, 1er métier puis 2e (cartes qui se retournent)
//   9,8 – 15  « Et pour tous : ingénieur·e » ; tout le monde lève le poing                       ← coupe 90 s
//  15 – 30    4 plans rapprochés (3,75 s chacun) : liste complète des métiers de chaque spécialité ← coupe 3 min
//  30 – 45    plan large : 3e (et 4e) métiers, puis de nouveau « Et pour tous : ingénieur·e »
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, keys, v3, toW, mat, mesh, box, cyl, group, makeStage, camShots, camDrift, glow, noShadow } from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { table, portable, ecranCode, ecranCAO, imprimante3D, panneauPV, eolienne, batiment, arbre } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { casqueChantier, gilet, theodolite, grue, rackReseau, carteElec } from '../kit/extra/t679_kit.js';

const XI = [-3.45, -1.15, 1.15, 3.45];
const H0 = .18; // dessus des socles
const SPE = [
  { code: 'AC', mot: 'bâtiment', nom: 'Architecture et construction', metiers: ['Conducteur·rice de travaux', 'Technicien·ne bureau d\'études bâtiment', 'Géomètre', 'Architecte'] },
  { code: 'EE', mot: 'énergie', nom: 'Énergies et environnement', metiers: ['Technicien·ne énergies renouvelables', 'Installateur·rice solaire', 'Énergéticien·ne'] },
  { code: 'ITEC', mot: 'conception', nom: 'Innovation technologique et éco-conception', metiers: ['Dessinateur·rice-projeteur·se', 'Designer industriel·le', 'Technicien·ne méthodes'] },
  { code: 'SIN', mot: 'numérique', nom: 'Systèmes d\'information et numérique', metiers: ['Développeur·se', 'Technicien·ne réseaux et cybersécurité', 'Électronicien·ne'] },
];
// ordre des métiers sur les cartes du plan large : [recto 1, verso 1, recto 2, verso 2 (null = pas de retournement)]
// cartes du plan large (≥ 40 px, 2 lignes max dans 410 px) : seuls les métiers qui tiennent ; les autres sont dans les listes des plans rapprochés
const C1 = [['Conducteur·rice<br>de travaux', 'Géomètre'], ['Installateur·rice<br>solaire', 'Énergéticien·ne'], ['Designer<br>industriel·le', 'Technicien·ne<br>méthodes'], ['Développeur·se', 'Électronicien·ne']];
const C2 = ['Architecte', 'Installateur·rice<br>solaire', 'Dessinateur·rice-<br>projeteur·se', 'Développeur·se'];
const TCU = [15, 18.75, 22.5, 26.25, 30]; // plans rapprochés

export default {
  id: 'T7',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [15, 32], ombre: { aire: 5.4, cible: [0, .6, -.2] }, soleil: [2.5, 8, 6] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 14 });
    [[-5.6, -1.6, 'palmier', 1.5], [5.6, -1.8, 'palmier', 1.3], [0, -3.2, 'rond', 1.1]].forEach(([x, z, type, h]) => arbre({ parent: scene, x, z, type, h }));

    // ---- socles des îlots
    S.I = XI.map((x, i) => { const g = group(scene, x, 0, 0);
      mesh(cyl(1.0, 1.04, H0, 32), mat(PAL.plateau, { flatShading: false, roughness: .7 }), 0, H0 / 2, 0, g);
      mesh(cyl(1.06, 1.06, .04, 32), mat(i % 2 ? PAL.vif : PAL.accent, { flatShading: false }), 0, .02, 0, g);
      return g; });
    const [IA, IE, IT, IS] = S.I;

    // ---- AC : grue, immeuble en construction, théodolite
    S.bat = batiment({ parent: IA, x: .42, y: H0, z: -.35, w: .5, h: .95, d: .44, toit: 'plat', couleur: 0xffffff, seed: 3 });
    S.grue = grue({ parent: IA, x: -.2, y: H0, z: -.6, h: 1.55, fleche: 1.0 });
    mesh(box(.14, .1, .14), mat(PAL.accent), 0, -.07, 0, S.grue.charge);
    S.theo = theodolite({ parent: IA, x: .02, y: H0, z: .62, ry: -.3, h: .95 });
    // ---- EE : panneaux solaires + éolienne
    S.pv1 = panneauPV({ parent: IE, x: -.3, y: H0, z: .1, ry: .25, cols: 2, rangs: 1, pw: .34, ph: .55, incl: .55 });
    S.pv2 = panneauPV({ parent: IE, x: .45, y: H0, z: -.15, ry: -.1, cols: 1, rangs: 1, pw: .34, ph: .55, incl: .55 });
    S.eol = eolienne({ parent: IE, x: -.5, y: H0, z: -.65, h: 1.45, pale: .5, ry: .3 });
    S.soleil = glow(0xffe08a, 1.4, IE); S.soleil.position.set(.7, 2.1, -.8);
    // ---- ITEC : table, portable CAO, imprimante 3D
    S.tabI = table({ parent: IT, x: -.15, y: H0, z: -.2, w: 1.0, d: .55, h: .78 });
    S.pcI = portable({ parent: IT, x: .1, y: H0 + .78, z: -.2, ry: 2.5, ecran: ecranCAO });
    S.imp = imprimante3D({ parent: IT, x: -.4, y: H0 + .78, z: -.22, ry: .3, echelle: .9 });
    // ---- SIN : table, portable code, baie réseau, carte électronique
    S.tabS = table({ parent: IS, x: .1, y: H0, z: -.2, w: 1.0, d: .55, h: .78 });
    S.pcS = portable({ parent: IS, x: .28, y: H0 + .78, z: -.15, ry: -1.0, ecran: ecranCode });
    S.carte = carteElec({ parent: IS, x: -.18, y: H0 + .78, z: -.25, ry: .3 });
    S.rack = rackReseau({ parent: IS, x: -.62, y: H0, z: -.45, ry: .4, h: 1.0 });

    // ---- les quatre pros (tenues de métier)
    S.P = [
      eleve({ parent: scene, peau: 'caramel', cheveux: 'noir', coiffure: 'queue', fille: true, haut: PAL.habits[5], bas: PAL.pantalons[1], chaussures: COMMUN.sombre }),
      eleve({ parent: scene, peau: 'brun', cheveux: 'brunFonce', coiffure: 'court', haut: PAL.habits[1], bas: PAL.pantalons[4], chaussures: COMMUN.sombre }),
      eleve({ parent: scene, peau: 'beige', cheveux: 'chatain', coiffure: 'carre', fille: true, lunettes: true, haut: PAL.vif, bas: PAL.pantalons[0], chaussures: PAL.clair }),
      eleve({ parent: scene, peau: 'ebene', cheveux: 'noir', coiffure: 'court', casque: PAL.accent, haut: PAL.primaire, bas: PAL.pantalons[3], chaussures: PAL.clair }),
    ];
    // budget : pas d'ombre portée pour les petits détails (têtes, accessoires, décor secondaire)
    S.P.forEach(p => noShadow(p.head)); [S.grue.root, S.rack.root, S.imp.root, S.pcI.root, S.pcS.root, S.eol.root].forEach(noShadow);
    scene.children.forEach(c => { if (c.isGroup && c !== S.I[0] && !S.I.includes(c) && !S.P.some(p => p.root === c)) noShadow(c); });
    casqueChantier(S.P[0], PAL.accent); gilet(S.P[0], 0xf7d038);
    casqueChantier(S.P[1], 0xffffff); gilet(S.P[1], PAL.accent);
    scene.updateMatrixWorld(true);
    const devant = (pc, d) => { const n = pc.normale(), p = toW(pc.root); return { x: p.x + n.x * d, z: p.z + n.z * d, ry: Math.atan2(-n.x, -n.z) }; };
    S.base = [
      { ...(() => { const p = toW(IA, -.2, 0, .1); return { x: p.x, z: p.z }; })(), ry: .45 },
      { ...(() => { const p = toW(IE, .5, 0, -.78); return { x: p.x, z: p.z }; })(), ry: -.15 },
      devant(S.pcI, .52), devant(S.pcS, .52),
    ];

    // ---- bulles, pastilles
    S.bulles = [bulle(scene, 'ampoule', { taille: .5 }), bulle(scene, 'eclair', { taille: .5 }), bulle(scene, 'engrenage', { taille: .5 }), bulle(scene, 'wifi', { taille: .5 })];
    S.okS = pastille(scene, 'Ça compile !', { largeur: 1.5 });
    S.eclats = S.P.map(() => eclat(scene));

    // ---- caméra
    S.plans = {
      w0: { pos: [0, 2.3, 10.2], look: [0, .92, 0] }, w1: { pos: [.3, 2.25, 9.9], look: [0, .94, 0] },
      w2: { pos: [-.45, 2.4, 10.2], look: [0, .92, 0] }, w3: { pos: [.35, 2.35, 9.85], look: [0, .94, 0] },
      cu: XI.map(x => [{ pos: [x - 1.55, 2.0, 5.4], look: [x - 1.15, .62, -.1] }, { pos: [x - 1.35, 1.95, 5.0], look: [x - 1.12, .64, -.1] }]),
    };

    // ---- texte
    ctx.ov.standard('Des <em>métiers</em> d\'avenir');
    const O = S.O = { tete: [], c1: [], c2: [], panneau: [], liste: [] };
    const F = (w, px) => `font:${w} ${px}px Inter,system-ui,sans-serif`;
    const face = (txt) => `<div style="${F(800, 40)};line-height:1.1;white-space:nowrap">${txt}</div>`;
    SPE.forEach((s, i) => {
      const cx = 96 + 432 * i + 216; // colonnes fixes (le plan large est cadré dessus)
      O.tete.push(ctx.ov.el(`<span style="${F(900, 50)};color:var(--accent)">${s.code}</span><span style="${F(700, 40)};margin-left:12px">${s.mot}</span>`,
        { left: (cx - 205) + 'px', top: '126px', width: '410px', textAlign: 'center', whiteSpace: 'nowrap', padding: '6px 0 8px', borderRadius: '40px', background: 'rgba(var(--bandeRGB),.85)', border: '2px solid rgba(255,255,255,.35)' }));
      O.c1.push(ctx.ov.carte({ x: cx - 205, y: 212, w: 410, h: 128, recto: face(C1[i][0]), verso: face(C1[i][1]) }));
      O.c2.push(ctx.ov.carte({ x: cx - 205, y: 212, w: 410, h: 128, recto: face(C2[i]), verso: '' }));
      // plan rapproché : panneau titre + liste complète
      O.panneau.push(ctx.ov.el(`<div style="${F(900, 60)};color:var(--accent);line-height:1">${s.code}</div><div style="${F(700, 40)};margin-top:6px">${s.nom}</div>`,
        { left: '96px', top: '96px', whiteSpace: 'nowrap', padding: '18px 30px 20px', borderRadius: '26px', background: 'rgba(var(--bandeRGB),.88)', border: '2px solid rgba(255,255,255,.3)' }));
      O.liste.push(ctx.ov.liste(s.metiers, { left: '96px', top: '276px', fontSize: '40px', padding: '18px 30px', borderRadius: '26px', background: 'rgba(var(--bandeRGB),.82)', maxWidth: '980px', whiteSpace: 'nowrap' }));
    });
    O.tous = ctx.ov.el(`<span style="${F(800, 54)}">Et pour tous :</span> <span style="${F(900, 64)};color:var(--accent)">ingénieur·e</span>`,
      { left: '0px', top: '226px', width: '1920px', textAlign: 'center', whiteSpace: 'nowrap' });
    O.tousFond = O.tous.el; O.tousFond.style.textShadow = '0 4px 18px rgba(0,0,0,.55)';
  },

  update(t, ctx) {
    const S = ctx.S, { P, plans, O } = S; const camera = ctx.camera; const [IA, IE, IT, IS] = S.I;

    // ================= quel plan ?
    const cu = (i) => pulse(t, TCU[i] - .05, TCU[i] + .25, TCU[i + 1] - .05, TCU[i + 1] + .25) * (i === 3 ? 1 : 1);
    const cuI = [0, 1, 2, 3].map(i => i === 3 ? pulse(t, TCU[3] - .05, TCU[3] + .25, 30.05, 30.35) : cu(i));
    const large = clamp(1 - cuI.reduce((a, b) => a + b, 0));
    const tous1 = pulse(t, 9.8, 10.3, 15.4, 15.6), tous2 = pulse(t, 38.2, 38.7, 47, 48);

    // ================= AC : grue, immeuble qui monte, théodolite
    S.bat.root.scale.y = keys(t, [[0, .42], [3.6, .56], [8.2, .7], [17.2, .85], [34, 1]]);
    S.bat.allumer(sstep(40, 42, t) * .4);
    const cyc = (t0, T) => ((t - t0) % T + T) % T / T;
    const u = cyc(.3, 4.6); // un aller-retour de la grue
    S.grue.tourner(lerp(lerp(-2.6, -.4, sstep(.12, .42, u)), -2.6, sstep(.62, .92, u)));
    S.grue.crochet(.35 + .45 * (1 - pulse(u, .02, .1, .5, .58)), .8);
    S.grue.charge.visible = u > .06 && u < .55;
    S.theo.tete.rotation.y = Math.sin(t * .6) * .3;
    // ================= EE : panneau posé (2 fois), éolienne, soleil
    const pose = (t0) => ({ h: (1 - sstep(t0, t0 + 1.2, t)) * .55 * (t >= t0 - .6 ? sstep(t0 - .6, t0 - .2, t) : 0), k: pulse(t, t0 + 1.1, t0 + 1.4, t0 + 2.4, t0 + 3) });
    const p1 = pose(1.6), p2 = pose(19.6);
    const lev = Math.max(p1.h, p2.h); S.pv2.root.position.y = H0 + lev; S.pv2.root.rotation.z = Math.sin(t * 3) * .04 * (lev > .01 ? 1 : 0);
    S.pv2.reflet(.25 + .6 * Math.max(p1.k, p2.k) + .15 * Math.sin(t * 1.4)); S.pv1.reflet(.3 + .15 * Math.sin(t * 1.4 + 1));
    S.eol.tourner(-t * 2.6); S.soleil.material.opacity = .55 + .1 * Math.sin(t * 1.2);
    // ================= ITEC : CAO + impression 3D
    S.pcI.draw(t, {}, ecranCAO);
    const kImp = (t < 15 ? sstep(.5, 8.5, t) : t < 22.4 ? 1 : sstep(22.6, 25.6, t)); S.imp.imprimer(kImp, t);
    // ================= SIN : code, LED
    const okS = pulse(t, 28.3, 28.6, 31.5, 32);
    S.pcS.draw(t, { avance: t < 26.5 ? ((t * .09) % 1) * .8 + .2 : Math.min(1, .3 + (t - 26.5) * .4), ok: okS }, ecranCode);
    S.rack.leds(t, 1); S.carte.led(.5 + .5 * Math.sin(t * 6) * (Math.sin(t * 6) > 0 ? 1 : 0));

    // ================= personnages
    // victoire vivante : poings levés, puis saluts (mains qui s'agitent) et petits sauts — jamais figé plus de 4 s
    const joie = (i) => pulse(t, 9.8 + i * .12, 10.3 + i * .12, 12.5 + i * .1, 13 + i * .1) + pulse(t, 38.2 + i * .12, 38.7 + i * .12, 41.2 + i * .1, 41.7 + i * .1);
    const salut = (i) => pulse(t, 12.6 + i * .1, 13.1 + i * .1, 15.4, 15.8) + pulse(t, 41.3 + i * .15, 41.8 + i * .15, 47, 48);
    const hop = (i) => Math.sin(prog(t, 13.6 + i * .15, 14.1 + i * .15) * Math.PI) + Math.sin(prog(t, 43.6 + i * .2, 44.1 + i * .2) * Math.PI);
    // AC
    const [A, E, Ti, Sx] = P;
    A.pose(t, S.base[0]);
    const vise = pulse(t, 15.6, 16.1, 17.9, 18.5);
    A.pencher(.35 * vise);
    A.pointer('d', toW(S.bat.root, 0, .7, 0), pulse(t, .6, 1, 3, 3.5) + pulse(t, 6.2, 6.6, 8.6, 9) + pulse(t, 31, 31.4, 34, 34.4));
    A.main('g', toW(S.theo.tete, 0, .1, 0), vise).main('d', toW(S.theo.tete, -.05, .05, .05), vise);
    A.hanche('g', (1 - vise) * (1 - joie(0)));
    A.poing('d', joie(0)).poing('g', joie(0) * .9, .95).saluer('d', t, salut(0) * (1 - vise));
    A.regarder(toW(S.grue.charge), (1 - vise) * pulse(t, 3.4, 3.8, 6, 6.4)).regarder(toW(S.theo.tete, 0, .1, .05), vise).regarder(toW(S.bat.root, 0, .6, 0), pulse(t, .4, .8, 3, 3.4) + pulse(t, 31, 31.4, 36, 36.4));
    A.sauter(Math.sin(prog(t, 10.1, 10.6) * Math.PI) + Math.sin(prog(t, 38.5, 39) * Math.PI) + hop(0)).sourire(clamp(.4 + joie(0) + salut(0))).fin();
    // EE
    E.pose(t, S.base[1]);
    const pose2 = Math.max(pulse(t, 1.2, 1.7, 2.8, 3.3), pulse(t, 19.2, 19.7, 20.8, 21.3));
    const pc = toW(S.pv2.root, 0, .3 + lev, -.05);
    E.tournerVers(pc, pose2 * .9); E.pencher(.3 * pose2);
    E.main('d', pc.clone().add(v3(-.12, 0, 0)), pose2).main('g', pc.clone().add(v3(.12, 0, 0)), pose2);
    E.pointer('g', toW(S.eol.rotor), pulse(t, 4.6, 5, 7, 7.5) + pulse(t, 21.4, 21.8, 22.2, 22.5));
    E.poing('d', joie(1) + pulse(t, 3.4, 3.7, 4.4, 4.8)).poing('g', joie(1), .9).saluer('g', t + .7, salut(1));
    E.regarder(pc, pose2).regarder(toW(S.eol.rotor), pulse(t, 4.4, 4.8, 7.2, 7.6)).regarder(v3(XI[1], 1.4, 6), pulse(t, 21.6, 22, 22.3, 22.5));
    E.sauter(Math.sin(prog(t, 10.2, 10.7) * Math.PI) + Math.sin(prog(t, 38.6, 39.1) * Math.PI) + hop(1)).sourire(clamp(.35 + joie(1) + pulse(t, 3.4, 3.7, 4.6, 5))).fin();
    // ITEC
    Ti.pose(t, S.base[2]);
    const tapeI = 1 - Math.max(pulse(t, 8.4, 8.8, 9.4, 9.8), pulse(t, 24.6, 25, 26, 26.4), clamp(joie(2) + salut(2)), pulse(t, 33, 33.4, 35, 35.4));
    Ti.pencher(.15 * tapeI);
    Ti.taper(S.pcI, t, tapeI);
    Ti.pointer('g', toW(S.imp.root, 0, .3, 0), pulse(t, 8.4, 8.8, 9.4, 9.8) + pulse(t, 24.6, 25, 26, 26.4) + pulse(t, 33, 33.4, 35, 35.4));
    Ti.poing('d', joie(2)).poing('g', joie(2), .92).saluer('d', t + 1.3, salut(2));
    Ti.regarder(toW(S.imp.root, 0, .25, 0), pulse(t, 8.2, 8.6, 9.6, 10) + pulse(t, 24.4, 24.8, 26.2, 26.6) + pulse(t, 32.8, 33.2, 35.2, 35.6));
    Ti.sauter(Math.sin(prog(t, 10.3, 10.8) * Math.PI) + Math.sin(prog(t, 38.7, 39.2) * Math.PI) + hop(2)).sourire(clamp(.35 + joie(2) + pulse(t, 25, 25.3, 26, 26.4))).fin();
    // SIN
    Sx.pose(t, S.base[3]);
    const tapeS = 1 - Math.max(clamp(joie(3) + salut(3)), pulse(t, 28.4, 28.8, 30.6, 31), pulse(t, 5.6, 6, 7, 7.4));
    Sx.pencher(.15 * tapeS);
    Sx.taper(S.pcS, t * 1.2, tapeS);
    Sx.poing('d', joie(3) + pulse(t, 28.5, 28.8, 30.4, 30.8)).poing('g', joie(3), .9).saluer('g', t + 2.1, salut(3));
    Sx.pointer('g', toW(S.rack.root, 0, .8, 0), pulse(t, 5.6, 6, 7, 7.4));
    Sx.regarder(toW(S.rack.root, 0, .8, 0), pulse(t, 5.5, 5.9, 7.1, 7.5));
    if (t > 28.6 && t < 29.8) Sx.hocher(t, pulse(t, 28.6, 28.8, 29.5, 29.8));
    Sx.sauter(Math.sin(prog(t, 10.4, 10.9) * Math.PI) + Math.sin(prog(t, 38.8, 39.3) * Math.PI) + hop(3)).sourire(clamp(.35 + joie(3) + pulse(t, 28.5, 28.8, 30.4, 30.8))).fin();

    // plans rapprochés : on n'affiche que le/la pro de l'îlot filmé (le panneau de texte ne doit couvrir aucun visage voisin)
    P.forEach((p, j) => { p.root.visible = !cuI.some((k, i) => i !== j && k > .5); });
    // ================= caméra
    const ks = [[0, plans.w0], [9.6, plans.w1]];
    for (let i = 0; i < 4; i++) { ks.push([TCU[i], ks[ks.length - 1][1]]); ks.push([TCU[i] + .3, plans.cu[i][0]]); ks.push([TCU[i + 1] - .05, plans.cu[i][1]]); }
    ks.push([30.3, plans.w2]); ks.push([46, plans.w3]);
    // les plans rapprochés : raccord vif (0,3 s) depuis le plan précédent
    camShots(camera, t, ks); camDrift(camera, t, .02);

    // ================= bulles, éclats (après la caméra)
    S.bulles[0].montrer(t, 2.4, 4.4, A.tete(), camera, { dx: .28 });
    S.bulles[1].montrer(t, 4.6, 6.6, E.tete(), camera, { dx: .28 });
    S.bulles[2].montrer(t, 1.0, 3.2, Ti.tete(), camera, { dx: -.3 });
    S.bulles[3].montrer(t, 3.4, 5.4, toW(S.rack.root, 0, 1.1, 0), camera, { dx: .2, dy: .2 });
    S.okS.montrer(t, 28.4, 30.2, toW(S.pcS.root, 0, .35, 0), camera, { dx: -.75, dy: .2 });
    P.forEach((p, i) => S.eclats[i].jouer(t, 10.2 + i * .12, p.tete().add(v3(0, .45, 0)), .9));

    // ================= texte
    const kL = sstep(.5, 1, large);
    O.tete.forEach((it, i) => it.voir(pop(t, .5 + i * .2, .45) > 0 ? clamp(prog(t, .5 + i * .2, .7 + i * .2) * 2) * kL : 0, { ech: .6 + .4 * backOut(prog(t, .5 + i * .2, .95 + i * .2)) }));
    O.c1.forEach((c, i) => { const t0 = 1.0 + i * .25; c.voir(clamp(prog(t, t0, t0 + .25)) * kL * (1 - sstep(9.6, 9.9, t)), { ech: .7 + .3 * backOut(prog(t, t0, t0 + .45)) }); c.retourner(sstep(5.6 + i * .2, 6.3 + i * .2, t)); });
    O.c2.forEach((c, i) => { const t0 = 30.5 + i * .2; c.voir(clamp(prog(t, t0, t0 + .25)) * kL * (1 - sstep(38, 38.3, t)), { ech: .7 + .3 * backOut(prog(t, t0, t0 + .45)) }); c.retourner(0); });
    O.tous.voir(Math.max(tous1, tous2) * kL, { ech: .7 + .3 * backOut(prog(t, 9.8, 10.3) + prog(t, 38.2, 38.7)) });
    for (let i = 0; i < 4; i++) { const k = sstep(.5, 1, cuI[i]); const t0 = TCU[i] + .3;
      O.panneau[i].voir(k * clamp(prog(t, t0, t0 + .3) * 2), { dx: -40 * (1 - easeO(prog(t, t0, t0 + .4))) });
      if (k > 0) O.liste[i].cascade(t, t0 + .25, .3); else O.liste[i].voir(0);
      O.liste[i].voir(k); }
    ctx.ov.intro(t);
  },
};
const easeO = (u) => 1 - Math.pow(1 - clamp(u), 3);
