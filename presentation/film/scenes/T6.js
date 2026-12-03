// STI2D · T6 « Bac STI2D → ingénieur·e : c'est possible » — 40 s (5 min) · 25 s (3 min) · 15 s (90 s)
// Un grand escalier de blocs : Bac STI2D → BTS ou BUT → Prépa TSI (au lycée, en orange) → Écoles d'ingénieurs → Ingénieur·e.
// Un palier « Licence » (avec son panneau) part du palier du bac. Quatre élèves, plusieurs parcours.
// Règle de lisibilité (5 m) : en plan large, des étiquettes courtes (≥ 40 px) ; les détails dans des plans serrés.
// Découpage :
//   0 –  4,6  plan large : les 5 marches s'étiquettent ; Amani (diplôme en main) monte au palier BTS/BUT
//   4,6 – 7,4 plan moyen BTS/BUT : « BTS ou BUT · la voie n°1 »
//   7,4 – 11  plan rapproché : Amani gagne la Prépa TSI, le mini-lycée s'allume, « conçue pour les bacs STI2D »
//  11 – 15    plan large : écoles d'ingénieurs puis sommet + fanion « Ingénieur·e » ; poing levé       ← coupe 90 s
//  15 – 20    plan moyen : Noah monte au BTS/BUT : « BTS CIEL, BTS ATI » · « BUT : places réservées aux bacs techno »
//  20 – 25    plan moyen : Léa rejoint la Prépa TSI « aussi à La Réunion » ; poings levés        ← coupe 3 min
//  25 – 40    plan large qui tourne : les chemins s'illuminent (dont la Licence) ; saluts en vagues
import { THREE, clamp, lerp, sstep, pulse, prog, pop, backOut, v3, toW, mat, matGlow, mesh, box, cone, sph, group, makeStage, camShots, camDrift, glow, noShadow, canvasTex } from '../kit/core.js';
import { PAL, hex } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { batiment, arbre } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, eclat } from '../kit/bubbles.js';
import { epingle, diplome, drapeau } from '../kit/extra/t679_kit.js';

// paliers : [x, z, hauteur] — marches basses et rapprochées pour un plan large serré
const SP = 1.75, PW = 1.2, PD = 1.1;
const P = [0, 1, 2, 3, 4].map(i => [-3.5 + SP * i, .4 - .1 * i, .14 + .28 * i]);
const LIC = [-3.0, -2.8, .46];

/** Trajet sur les paliers. segs : [[de, a, t0, t1, ryFin], ...] (indices dans pts). Retour { y, m } pour pose()/marcher(). */
function trajet(t, pts, segs, ry0) {
  let s = segs[0], ryDeb = ry0;
  for (let i = 0; i < segs.length; i++) if (t >= segs[i][2]) { s = segs[i]; ryDeb = i ? segs[i - 1][4] : ry0; }
  const A = pts[s[0]], B = pts[s[1]]; const u = sstep(s[2], s[3], t);
  const y = t < s[2] ? A[2] : lerp(A[2], B[2], sstep(.18, .82, u)) + Math.sin(sstep(.18, .82, u) * Math.PI * 3) ** 2 * .035;
  return { y, m: { de: [A[0], A[1]], a: [B[0], B[1]], t0: s[2], t1: s[3], ryDebut: ryDeb, ryFin: s[4] } };
}

export default {
  id: 'T6',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [16, 34], ombre: { aire: 5.0, cible: [0, .8, -.4] }, soleil: [3, 8, 6] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 14 });

    // ---- paliers (blocs) + marches intermédiaires
    const cols = [PAL.clair, PAL.vif, PAL.accent, PAL.trait, 0xffffff];
    S.pal = P.map(([x, z, h], i) => { const w = i ? PW : PW + .2, g = group(scene, x - (i ? 0 : .1), 0, z);
      mesh(box(w, h, PD), mat(new THREE.Color(cols[i]).multiplyScalar(.82).getHex()), 0, h / 2, 0, g);
      mesh(box(w + .04, .06, PD + .04), mat(cols[i], { roughness: .6 }), 0, h + .03, 0, g);
      return g; });
    const gap = SP - PW;
    for (let i = 0; i < 4; i++) { const [x0, z0, h0] = P[i], [x1, z1, h1] = P[i + 1];
      [1, 2].forEach(k => { const hh = lerp(h0, h1, k / 3) + .03; mesh(box(gap / 2 + .005, hh, .78), mat(PAL.plateau), x0 + PW / 2 + gap * (k - .5) / 2, hh / 2, lerp(z0, z1, .5), scene); }); }
    // palier Licence (derrière le bac) + rampe + panneau planté dessus
    S.lic = group(scene, LIC[0], 0, LIC[1]);
    mesh(box(1.2, LIC[2], 1.0), mat(new THREE.Color(PAL.meuble).multiplyScalar(.85).getHex()), 0, LIC[2] / 2, 0, S.lic);
    mesh(box(1.24, .06, 1.04), mat(PAL.meuble), 0, LIC[2] + .03, 0, S.lic);
    { const a = v3(P[0][0] + .3, P[0][2] + .04, P[0][1] - PD / 2 + .08), b = v3(LIC[0] - .45, LIC[2] + .04, LIC[1] + .3);
      const r = mesh(box(.6, .05, a.distanceTo(b)), mat(PAL.plateau), 0, 0, 0, scene); r.position.copy(a).lerp(b, .5); r.lookAt(b); }
    S.panneau = group(S.lic, .42, LIC[2] + .06, -.15);
    mesh(box(.05, 1.75, .05), mat(PAL.neutre), 0, .875, 0, S.panneau);
    const texL = canvasTex(512, 228, (g, w, h) => { g.fillStyle = hex(PAL.clair); g.fillRect(0, 0, w, h); g.fillStyle = hex(PAL.nuit); g.font = '900 120px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Licence', w / 2, h / 2 + 6); });
    mesh(box(.95, .42, .05), [mat(PAL.clair), mat(PAL.clair), mat(PAL.clair), mat(PAL.clair), new THREE.MeshStandardMaterial({ map: texL, roughness: .7 }), mat(PAL.clair)], 0, 1.72, .03, S.panneau);

    // ---- Prépa TSI : anneau lumineux + mini-lycée + repère « ici »
    S.anneauM = matGlow(PAL.accent, 0xb86a00);
    const an = mesh(new THREE.TorusGeometry(.72, .03, 5, 32), S.anneauM, P[2][0], P[2][2] + .07, P[2][1], scene); an.rotation.x = Math.PI / 2; an.scale.set(1, .9, 1); an.castShadow = false;
    S.halo = glow(PAL.accent, 2.4, scene); S.halo.position.set(P[2][0], P[2][2] + .5, P[2][1]);
    S.lycee = batiment({ parent: scene, x: P[2][0] + .3, z: P[2][1] - .28, y: P[2][2] + .06, w: .46, h: .4, d: .34, toit: 'vert', couleur: 0xffffff, seed: 7 });
    S.pin = group(scene, P[2][0] + .3, P[2][2] + .9, P[2][1] - .28);
    mesh(cone(.07, .2, 8), mat(PAL.accent), 0, -.1, 0, S.pin).rotation.x = Math.PI; mesh(sph(.1, 10, 8), mat(PAL.accent), 0, .04, 0, S.pin); mesh(sph(.04, 8, 6), mat(0xffffff), 0, .05, .07, S.pin);
    noShadow(S.pin);

    // ---- sommet : fanion blanc, texte vert foncé (contraste)
    S.drap = drapeau({ parent: scene, x: P[4][0] + .4, z: P[4][1] - .3, y: P[4][2] + .06, h: 1.4, l: 1.1, texte: 'Ingénieur·e', fond: 0xffffff, encre: PAL.primaire });
    // ---- décor
    [[-5.9, -1.0, 'palmier', 1.3], [5.3, -2.4, 'palmier', 1.5], [5.2, .5, 'rond', .9], [-.3, -2.5, 'rond', 1.0]].forEach(([x, z, type, h]) => noShadow(arbre({ parent: scene, x, z, type, h }).root));

    // ---- chemins lumineux
    const pt = (p, dy = .25) => v3(p[0], p[2] + .06 + dy, p[1]);
    S.chemins = [new THREE.CatmullRomCurve3(P.map(p => pt(p))),
      new THREE.CatmullRomCurve3([pt(P[0]), pt([(P[0][0] + LIC[0]) / 2, (P[0][1] + LIC[1]) / 2 - .3, (P[0][2] + LIC[2]) / 2]), pt(LIC)])];
    S.billes = []; for (let i = 0; i < 9; i++) S.billes.push({ s: glow(i < 6 ? PAL.accentClair : PAL.trait, .32, scene), c: i < 6 ? 0 : 1, ph: i < 6 ? i / 6 : (i - 6) / 3 });

    // ---- élèves
    S.A = eleve({ parent: scene, peau: 'fonce', cheveux: 'noir', coiffure: 'afro', fille: true, haut: PAL.clair, bas: PAL.pantalons[1], chaussures: PAL.accent });
    S.B = eleve({ parent: scene, peau: 'dore', cheveux: 'brunFonce', coiffure: 'court', lunettes: true, haut: PAL.vif, bas: PAL.pantalons[0], chaussures: PAL.clair });
    S.C = eleve({ parent: scene, peau: 'clair', cheveux: 'auburn', coiffure: 'queue', fille: true, manchesCourtes: true, haut: PAL.habits[6], bas: PAL.pantalons[2], chaussures: PAL.clair });
    S.D = eleve({ parent: scene, peau: 'ebene', cheveux: 'noir', coiffure: 'chignon', haut: PAL.habits[3], bas: PAL.pantalons[3], chaussures: PAL.clair });
    S.dip = diplome({ parent: scene });
    const st = (p, dx = 0, dz = .1) => [p[0] + dx, p[1] + dz, p[2] + .06];
    S.ptsA = P.map(p => st(p, -.1)); S.ptsA[4] = st(P[4], -.2, .1);
    S.ptsB = [st(P[0], .28, -.25), st(P[1], .25, .05)];
    S.ptsC = [st(P[0], -.3, .1), st(P[1], -.25, .2), st(P[2], -.28, .2)];
    S.segA = [[0, 1, 1.3, 2.8, .3], [1, 2, 7.6, 9.0, .3], [2, 3, 11.1, 12.3, .2], [3, 4, 12.5, 13.7, -.15]];
    S.segB = [[0, 1, 15.6, 17.2, .25]];
    S.segC = [[0, 1, 17.4, 18.9, .3], [1, 2, 20.2, 21.6, .2]];
    S.Dpos = { x: LIC[0] - .3, z: LIC[1] + .2, y: LIC[2] + .06, ry: .3 };

    S.bulleA = bulle(scene, 'ampoule', { taille: .55 }); S.bulleD = bulle(scene, 'question', { taille: .5 });
    S.eclat = eclat(scene); S.eclat2 = eclat(scene); S.eclat3 = eclat(scene);

    // ---- caméra
    S.plans = {
      large: { pos: [.3, 2.4, 11.7], look: [.25, .74, -.3] }, large2: { pos: [.1, 2.35, 11.4], look: [.25, .76, -.3] },
      bts: { pos: [-2.2, 2.15, 6.3], look: [-1.75, 1.12, 0] }, bts2: { pos: [-2.1, 2.1, 6.0], look: [-1.75, 1.14, 0] },
      tsi: { pos: [1.9, 2.5, 5.8], look: [-.5, 1.4, -.1] }, tsi2: { pos: [1.75, 2.45, 5.5], look: [-.5, 1.42, -.1] },
      haut: { pos: [-.55, 2.75, 11.9], look: [.2, .92, -.3] }, haut2: { pos: [-.9, 2.85, 11.6], look: [.2, .94, -.3] },
      moyen: { pos: [-4.7, 2.3, 7.2], look: [-2.0, .98, -.2] }, moyen2: { pos: [-3.4, 2.4, 7.6], look: [-1.3, 1.25, -.1] },
      fin0: { pos: [1.35, 2.6, 11.8], look: [.25, .74, -.3] }, fin1: { pos: [-1.25, 2.85, 11.6], look: [.25, .74, -.3] },
    };

    // ---- texte
    ctx.ov.standard('Bac STI2D → <em>ingénieur·e</em> : c\'est possible');
    const F = (w, px) => `font:${w} ${px}px Inter,system-ui,sans-serif`;
    const clair = `background:var(--carte);color:var(--encre);border-radius:22px;padding:8px 22px 10px;box-shadow:0 10px 28px rgba(0,0,0,.35);text-align:center;white-space:nowrap;line-height:1.08;`;
    const orange = `background:var(--accent);color:#2a1600;border-radius:24px;padding:8px 24px 10px;text-align:center;white-space:nowrap;line-height:1.08;border:4px solid #fff;box-shadow:0 0 0 6px rgba(243,156,18,.4),0 14px 34px rgba(0,0,0,.4);`;
    const sombre = `background:rgba(var(--bandeRGB),.92);color:var(--texte);border:2px solid rgba(255,255,255,.45);border-radius:22px;padding:6px 22px 8px;white-space:nowrap;`;
    const O = S.O = {};
    // étiquettes du plan large (courtes, ≥ 40 px)
    O.bac = epingle(ctx.ov, `<div style="${sombre}${F(800, 40)}">Bac STI2D</div>`);
    O.bts = epingle(ctx.ov, `<div style="${clair}${F(900, 44)}">BTS ou BUT</div>`);
    O.tsi = epingle(ctx.ov, `<div style="${orange}${F(900, 48)}">Prépa TSI</div>`);
    O.eco = epingle(ctx.ov, `<div style="${clair}${F(900, 40)}">Écoles<br>d'ingénieurs</div>`);
    O.ing = epingle(ctx.ov, `<div style="${clair}border:4px solid var(--accent);${F(900, 42)}">Ingénieur·e !</div>`);
    O.lic = epingle(ctx.ov, `<div style="${clair}${F(900, 42)}">Licence</div>`);
    // cartes des plans serrés (fixes, en haut à gauche, jamais sur un visage)
    O.btsG = ctx.ov.el(`<div style="${clair}padding:14px 34px 18px;text-align:left"><div style="${F(900, 72)}">BTS ou BUT</div><div style="display:inline-block;margin-top:8px;padding:4px 22px;border-radius:40px;background:var(--vif);color:#fff;${F(800, 48)}">la voie n°1</div></div>`, { right: '96px', top: '150px' });
    O.tsiG = ctx.ov.el(`<div style="${orange}padding:14px 34px 18px;text-align:left"><div style="${F(900, 72)}">Prépa TSI</div><div style="${F(900, 46)};margin-top:4px">★ conçue pour les bacs STI2D</div></div>`, { left: '110px', top: '96px' });
    O.ex = ctx.ov.el(`<div style="${clair}${F(800, 46)}">BTS CIEL, BTS ATI</div>`, { right: '96px', top: '150px' });
    O.but = ctx.ov.el(`<div style="${clair}text-align:left;${F(800, 46)}">BUT : places réservées<br>aux bacs techno</div>`, { right: '96px', top: '254px' });
    O.lyc = ctx.ov.el(`<div style="${orange}text-align:left;padding:12px 30px 16px"><div style="${F(900, 60)}">Prépa TSI</div><div style="${F(800, 46)};margin-top:2px">aussi à La Réunion</div></div>`, { right: '96px', top: '150px' });
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, C, D, plans, O } = S; const camera = ctx.camera;

    // ================= caméra (d'abord : les regards, étiquettes et bulles en dépendent)
    camShots(camera, t, [[0, plans.large], [4.6, plans.large2], [4.95, plans.bts], [7.3, plans.bts2], [7.65, plans.tsi], [10.9, plans.tsi2], [11.25, plans.haut], [15.0, plans.haut2],
      [15.35, plans.moyen], [19.8, plans.moyen], [20.2, plans.moyen2], [25.0, plans.moyen2], [25.4, plans.fin0], [41, plans.fin1]]);
    camDrift(camera, t, .02);
    const w = (a, b) => pulse(t, a - .05, a + .25, b - .05, b + .25);
    const kBts = sstep(.5, 1, w(4.75, 7.45)), kTsi = sstep(.5, 1, w(7.45, 11.05)), kM1 = sstep(.5, 1, w(15.15, 19.95)), kM2 = sstep(.5, 1, w(19.95, 25.2));
    const kL = clamp(1 - sstep(0, .5, w(4.75, 7.45) + w(7.45, 11.05) + w(15.15, 19.95) + w(19.95, 25.2)));
    const camLook = v3(camera.position.x, 1.5, camera.position.z);

    // ================= décor animé
    const tsiK = sstep(1.0, 1.6, t);
    const flash = pulse(t, 9.0, 9.3, 10.2, 11) + pulse(t, 21.5, 21.8, 22.6, 23.4);
    S.anneauM.userData.set(tsiK * (.55 + .3 * Math.sin(t * 4)) + flash * .5);
    S.halo.material.opacity = tsiK * (.25 + .1 * Math.sin(t * 4)) + flash * .35;
    S.lycee.allumer(tsiK * .35 + flash * .65 + sstep(26, 28, t) * .3);
    const kp = pop(t, 1.4, .5); S.pin.visible = kp > .01; S.pin.scale.setScalar(Math.max(.001, kp)); S.pin.position.y = P[2][2] + .92 + Math.abs(Math.sin(t * 3)) * .1; S.pin.rotation.y = t * 1.5;
    S.drap.flotter(t, .05 + .95 * sstep(13.0, 14.0, t));
    const allume = sstep(.2, 1, t) * (.55 + .45 * sstep(25.5, 27, t));
    S.billes.forEach(b => { const u = ((t * (b.c ? .3 : .16) + b.ph) % 1); b.s.position.copy(S.chemins[b.c].getPointAt(u)); b.s.material.opacity = (b.c ? sstep(2.4, 3.2, t) : 1) * allume * Math.sin(u * Math.PI) * .9; });

    // ================= Amani (A) : gravit tout l'escalier
    const tA = trajet(t, S.ptsA, S.segA, .35);
    A.pose(t, { x: S.ptsA[0][0], z: S.ptsA[0][1], y: tA.y, ry: .35 }); A.marcher(t, tA.m);
    const joieTSI = pulse(t, 9.1, 9.4, 10.4, 10.9), joieTop = pulse(t, 13.8, 14.2, 25.5, 26.2);
    const haut = toW(S.pal[4], 0, 2.4, 0);
    A.pointer('d', haut, pulse(t, .2, .6, 1.0, 1.3)).pointer('d', toW(S.pal[2], 0, 1.2, 0), pulse(t, 5.6, 6.0, 6.9, 7.3));
    A.poing('d', joieTSI + joieTop).poing('g', pulse(t, 14.1, 14.5, 25.5, 26.2), .95);
    A.saluer('g', t, pulse(t, 27, 27.5, 31, 31.6) + pulse(t, 34.5, 35, 41, 42)).saluer('d', t * 1.1, pulse(t, 30.5, 31, 34.2, 34.8));
    A.regarder(haut, pulse(t, .1, .4, 1.1, 1.5)).regarder(toW(S.lycee.root, 0, .3, 0), pulse(t, 9.1, 9.5, 10.6, 11.1)).regarder(camLook, pulse(t, 5.0, 5.4, 5.7, 6.0) + pulse(t, 14.2, 14.8, 40, 41));
    if (t > 4.9 && t < 5.9) A.hocher(t, pulse(t, 4.9, 5.1, 5.6, 5.9));
    A.sauter(Math.sin(prog(t, 9.15, 9.65) * Math.PI)).sauter(Math.sin(prog(t, 13.85, 14.35) * Math.PI)).sauter(Math.sin(prog(t, 32, 32.5) * Math.PI));
    A.sourire(clamp(.35 + joieTSI + joieTop + pulse(t, 4.9, 5.2, 6.6, 7))).fin();
    const mg = A.mainW('g'); S.dip.root.position.copy(mg); S.dip.root.rotation.set(0, A.root.rotation.y, .3 + .9 * joieTop);

    // ================= Noah (B) : monte au palier BTS/BUT (la voie n°1)
    const tB = trajet(t, S.ptsB, S.segB, .45);
    B.pose(t, { x: S.ptsB[0][0], z: S.ptsB[0][1], y: tB.y, ry: .45 }); B.marcher(t, tB.m);
    const joieB = pulse(t, 23.6, 24, 25.6, 26.2);
    B.applaudir(t, pulse(t, 13.9, 14.2, 14.9, 15.3)).poing('d', joieB + pulse(t, 17.4, 17.7, 18.6, 19)).saluer('g', t, pulse(t, 28, 28.5, 32, 32.6) + pulse(t, 36, 36.5, 41, 42));
    B.regarder(A.tete(), pulse(t, 1, 1.5, 3.2, 3.6) + pulse(t, 13.6, 14, 15, 15.4)).regarder(camLook, pulse(t, 17.3, 17.7, 19.3, 19.8));
    B.sauter(Math.sin(prog(t, 23.7, 24.2) * Math.PI)).sourire(clamp(.3 + joieB + pulse(t, 13.9, 14.2, 15, 15.4) + pulse(t, 17.3, 17.6, 19.3, 19.8))).fin();

    // ================= Léa (C) : rejoint la Prépa TSI
    const tC = trajet(t, S.ptsC, S.segC, .5);
    C.pose(t, { x: S.ptsC[0][0], z: S.ptsC[0][1], y: tC.y, ry: .5 }); C.marcher(t, tC.m);
    const joieC = pulse(t, 21.7, 22, 25.6, 26.2);
    C.saluer('d', t, pulse(t, 1.2, 1.6, 3.2, 3.6) + pulse(t, 33, 33.5, 38, 38.6)).poing('g', joieC).poing('d', pulse(t, 23.6, 24, 25.6, 26.2), .9);
    C.regarder(A.tete(), pulse(t, .9, 1.4, 3.4, 3.8) + pulse(t, 13.6, 14, 15, 15.4)).regarder(toW(S.lycee.root, 0, .3, 0), pulse(t, 21.7, 22.1, 22.9, 23.4));
    C.sauter(Math.sin(prog(t, 21.75, 22.25) * Math.PI)).sourire(clamp(.3 + joieC)).fin();

    // ================= Inès (D) : sur la Licence, montre le panneau puis salue
    D.pose(t, S.Dpos);
    const panW = toW(S.panneau, 0, 1.7, 0);
    D.pointer('g', panW, pulse(t, 2.6, 3.0, 4.0, 4.4) + pulse(t, 26, 26.4, 27.6, 28));
    D.saluer('d', t, pulse(t, 29, 29.5, 33, 33.6) + pulse(t, 36.6, 37.2, 41, 42));
    D.regarder(panW, pulse(t, 2.4, 2.8, 4.2, 4.6) + pulse(t, 25.8, 26.2, 27.8, 28.2)).regarder(A.tete(), pulse(t, 13.6, 14, 15, 15.4) + pulse(t, 28.4, 28.8, 41, 42));
    D.sourire(clamp(.3 + pulse(t, 28.5, 29, 41, 42))).fin();

    // ================= bulles, éclats
    S.bulleA.montrer(t, 3.0, 4.5, A.tete(), camera, { dx: -.3 });
    S.bulleD.montrer(t, 11.4, 13.2, D.tete(), camera, { dx: .3 });
    S.eclat.jouer(t, 9.15, toW(S.pal[2], 0, 1.9, 0), 1.2);
    S.eclat2.jouer(t, 13.9, A.tete().add(v3(-.25, .3, 0)), 1.1, .7);
    S.eclat3.jouer(t, 21.8, C.tete().add(v3(0, .3, 0)), 1.0);

    // ================= textes
    const ap = (t0) => backOut(prog(t, t0, t0 + .45));
    const E1 = (o) => { if (o.ech !== undefined && Math.abs(o.ech - 1) < 1e-4) delete o.ech; return o; };
    const vis = (t0) => clamp(prog(t, t0, t0 + .25) * 4);
    const front = (p) => v3(p[0], p[2] + .06, p[1] + PD / 2 + .02);
    O.bac.suivre(front(P[0]), camera, vis(.4) * kL, E1({ ay: .5, ech: ap(.4) }));
    O.bts.suivre(front(P[1]), camera, vis(.8) * kL, E1({ ay: .15, ech: ap(.8) }));
    O.tsi.suivre(front(P[2]), camera, vis(1.2) * kL, E1({ ay: .15, ech: ap(1.2) * (1 + .06 * pulse(t, 13.6, 13.8, 14.2, 14.6)) }));
    O.eco.suivre(front(P[3]), camera, vis(1.6) * kL, E1({ ay: .1, ech: ap(1.6) }));
    O.ing.suivre(front(P[4]), camera, vis(2.0) * kL, E1({ ay: .1, ech: ap(2.0) }));
    O.lic.suivre(toW(S.panneau, 0, 1.72, .06), camera, vis(2.4) * kL, E1({ ay: .5, ech: ap(2.4) }));
    const G = (it, k, t0) => it.voir(k * clamp(prog(t, t0, t0 + .3) * 2), { dx: -40 * (1 - clamp(prog(t, t0, t0 + .4))) });
    G(O.btsG, kBts, 4.95); G(O.tsiG, kTsi, 7.7); G(O.ex, kM1, 15.6); G(O.but, kM1, 16.3); G(O.lyc, kM2, 20.3);

    ctx.ov.intro(t);
  },
};
