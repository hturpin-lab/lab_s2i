// STI2D · T2 « Apprendre par le concret » — 25 s (5 min) · 15 s (3 min) · 10 s (90 s)
// Trois flux colorés — MATIÈRE (blanc), ÉNERGIE (orange), INFORMATION (bleu) — partent de trois sources
// (stock de matière, panneau solaire, ordinateur) et se rejoignent dans un objet technique : un drone
// qui s'assemble, se charge, s'allume… et décolle. Puis les enseignements : IT 3 h + I2D 9 h en 1re, 2I2D 12 h en Tle.
//   0 – 4,2 s  les 3 flux convergent, le drone s'assemble (matière), la batterie se charge (énergie), la carte s'allume (info)
//   4,2 – 6 s  hélices, décollage, « Ça vole ! », les élèves exultent
//   6 – 10 s   cartes nettes IT · I2D (1re) et 2I2D (Tle) à droite, le drone en vol stationnaire   ← coupe 90 s (tout est posé)
//  10 – 15 s   le drone fait un tour d'honneur, les deux élèves se rejoignent : tope-là             ← coupe 3 min
//  15 – 21 s   atterrissage, vue éclatée : les 3 flux DANS l'objet (structure, batterie → moteurs, capteur → carte)
//  21 – 25 s   il se remonte, redécolle ; les cartes reviennent et restent
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, smoother, v3, toW, mat, matBasic, matGlow, mesh, box, cyl, sph, group, makeStage, camShots, camDrift, glow, tube, noShadow, wobble } from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { panneauPV, eolienne, portable, drone, ecranCode } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { LOGOS } from '../kit/overlay.js';

const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
const frac = (x) => x - Math.floor(x);
const CIEL = new THREE.Color(PAL.ciel[0]).getHex(); // bleu « information » (charte STI2D : ciel)
const HP = .55;         // hauteur du piédestal central
const DY = 1.2;         // hauteur de l'objet pendant l'assemblage
const VOL = 1.62;       // hauteur de vol stationnaire

/** Hauteur, position et inclinaison du drone à l'instant t (sans état). */
function vol(t) {
  let x = 0, z = 0, y, roul = 0, cap = .35 + .25 * Math.sin(t * .6);
  y = lerp(DY, VOL, smoother(prog(t, 4.6, 5.6)));                         // décollage
  const u = prog(t, 10.4, 13.0), r = .8 * sstep(0, .18, u) * (1 - sstep(.82, 1, u)), a = TAU * smoother(u); // tour d'honneur, en montant
  x = r * Math.sin(a); z = r * Math.cos(a); y += .9 * smoother(u) * (1 - smoother(prog(t, 14.0, 15.3))); roul = -.28 * r; if (u > 0 && u < 1) cap = a + Math.PI / 2;
  const at = smoother(prog(t, 15.6, 16.9)), ec = ecl(t);                  // atterrissage + éclaté (le drone monte un peu pour s'ouvrir)
  y = lerp(y, HP + .11 + .5 * ec, at);
  y = lerp(y, VOL, smoother(prog(t, 21.2, 22.3)));                         // second décollage
  y += (.025 * Math.sin(t * 2.1) + .012 * wobble(t, 3)) * (1 - at + smoother(prog(t, 21.2, 22.3)));
  return { x, y, z, roul, cap };
}
/** Écartement de la vue éclatée : très ouvert au début (pièces qui arrivent), refermé à 3,5 s ; réouvert 17 → 20,3 s. */
const ecl = (t) => 1.05 * (1 - smoother(prog(t, .7, 3.5))) + .62 * pulse(t, 16.9, 18, 19.9, 20.9);
/** Vitesse des hélices intégrée (angle). */
const helice = (t) => 70 * (rampe(t - 4.0, .7) - rampe(t - 15.9, .8) + rampe(t - 20.9, .5));

export default {
  id: 'T2',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [13, 30], ombre: { aire: 3.6, cible: [0, .6, 0] }, soleil: [3, 7.5, 5] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 10 });

    // ---- piédestal central (là où les flux se rejoignent)
    mesh(cyl(.42, .48, HP, 10), mat(PAL.plateau, { roughness: .7 }), 0, HP / 2, 0, scene);
    mesh(cyl(.5, .5, .035, 10), mat(PAL.accent), 0, HP - .01, 0, scene);
    S.cible = mesh(new THREE.RingGeometry(.2, .3, 24), matBasic(PAL.accentClair, { transparent: true, opacity: .0, side: THREE.DoubleSide }), 0, HP + .02, 0, scene); S.cible.rotation.x = -Math.PI / 2; S.cible.castShadow = false;

    // ---- source MATIÈRE (gauche) : caisse, plaques, bobine de filament, cubes
    const mat0 = group(scene, -2.45, 0, -.55); mat0.rotation.y = .5;
    mesh(box(.56, .34, .42), mat(PAL.meuble), 0, .17, 0, mat0);
    mesh(box(.5, .03, .38), mat(PAL.metal, { metalness: .4, roughness: .4 }), 0, .355, 0, mat0);
    mesh(box(.46, .03, .34), mat(PAL.clair), .02, .385, -.01, mat0);
    const bob = group(mat0, -.12, .47, .02); bob.rotation.x = Math.PI / 2;
    mesh(cyl(.13, .13, .09, 14), mat(PAL.vif), 0, 0, 0, bob); mesh(cyl(.06, .06, .1, 10), mat(PAL.clair), 0, 0, 0, bob);
    [[.13, .45, .08, PAL.clair], [.2, .44, -.08, PAL.trait], [.12, .51, -.06, PAL.clair]].forEach(([x, y, z, c]) => mesh(box(.07, .07, .07), mat(c), x, y, z, mat0).rotation.y = x * 4);
    // ---- source ÉNERGIE (fond) : panneaux solaires + petite éolienne
    S.pv = panneauPV({ parent: scene, x: -1.15, z: -2.5, ry: .3, cols: 3, pw: .42, ph: .62, incl: .55 });
    S.eol = eolienne({ parent: scene, x: 1.05, z: -2.9, h: 1.55, pale: .5, ry: -.2 });
    // ---- source INFORMATION (droite) : pupitre + ordinateur
    const pup = group(scene, 2.3, 0, -.05); pup.rotation.y = -.45;
    mesh(box(.5, .76, .4), mat(PAL.meubleFonce), 0, .38, 0, pup); mesh(box(.56, .03, .46), mat(PAL.plateau), 0, .775, 0, pup);
    S.pc = portable({ parent: pup, y: .79, ry: Math.PI / 2 + .55, ecran: ecranCode });

    // ---- l'objet technique : un drone (s'assemble, se charge, s'allume, décolle)
    S.dr = drone({ parent: scene, envergure: .62, couleur: PAL.clair, echelle: 2.2 });
    S.dr.root.rotation.order = 'YXZ';
    const P = S.dr.parts;
    P.batterie.material.emissive.setHex(PAL.accent);
    P.capteur.material.emissive.setHex(CIEL);
    S.ledCarte = matGlow(CIEL, 0x24413a); mesh(box(.03, .014, .03), S.ledCarte, .045, .012, .05, P.carte).castShadow = false;
    S.haloBat = glow(PAL.accent, .5, P.batterie); S.haloInfo = glow(CIEL, .4, P.carte);
    S.moteursM = P.moteurs.map(m => m.material);

    // ---- les 3 flux : tube translucide + « grains » qui avancent
    const C = v3(0, DY, 0);
    const flux = [
      { nom: 'mat', src: v3(-2.4, .62, -.55), col: PAL.clair, h: 1.1 },
      { nom: 'ene', src: v3(-1.12, 1.0, -2.35), col: PAL.accent, h: .9 },
      { nom: 'inf', src: v3(2.22, 1.0, -.06), col: CIEL, h: 1.1 },
    ];
    S.flux = flux.map((f, k) => {
      const m1 = f.src.clone().lerp(C, .35); m1.y += f.h * .8; const m2 = f.src.clone().lerp(C, .72); m2.y = C.y + f.h * .45;
      const tm = matBasic(f.col, { transparent: true, opacity: 0, depthWrite: false });
      const tb = tube([f.src, m1, m2, C], .022, tm, scene, 40); tb.castShadow = tb.receiveShadow = false;
      const curve = tb.userData.curve; const grains = [];
      for (let i = 0; i < 7; i++) {
        let g;
        if (f.nom === 'mat') g = mesh(box(.075, .075, .075), mat(PAL.clair), 0, 0, 0, scene);
        else if (f.nom === 'ene') { g = mesh(sph(.045, 8, 6), matBasic(PAL.accentClair), 0, 0, 0, scene); const h = glow(PAL.accent, .26, g); h.material.opacity = .9; }
        else { g = mesh(box(.085, .085, .016), matBasic(CIEL), 0, 0, 0, scene); }
        g.castShadow = false; grains.push(g);
      }
      return { ...f, tm, curve, grains, k };
    });

    // ---- deux élèves
    S.A = eleve({ parent: scene, ...casting(6) });                         // fille, carnation foncée, carré, lunettes
    S.B = eleve({ parent: scene, peau: 'dore', cheveux: 'brunFonce', coiffure: 'frange', haut: PAL.habits[1], bas: PAL.pantalons[1], bande: PAL.accent, chaussures: PAL.primaire });
    scene.updateMatrixWorld(true);
    const n = S.pc.normale(); const pcW = toW(S.pc.root);
    S.baseB = { x: pcW.x + n.x * .56, z: pcW.z + n.z * .56, ry: Math.atan2(-n.x, -n.z) };
    S.baseA = { x: -1.95, z: .5, ry: .85 };
    S.meet = v3(0, 1.98, 1.55); const ET = { fontSize: '42px', padding: '8px 24px' };
    S.marcheA = { de: [S.baseA.x, S.baseA.z], a: [-.52, 1.55], t0: 10.5, t1: 12.6, ryDebut: S.baseA.ry, ryFin: 1.05 };
    S.pasA = { de: [S.baseA.x, S.baseA.z], a: [-1.45, .2], t0: 5.6, t1: 6.6, ryDebut: S.baseA.ry, ryFin: .85 };
    S.marcheA.de = S.pasA.a; S.marcheA.ryDebut = .85;
    S.pasB = { de: [S.baseB.x, S.baseB.z], a: [1.2, .2], t0: 5.9, t1: 7.0, ryDebut: S.baseB.ry, ryFin: -.85 };
    S.retourA = { de: [-.52, 1.55], a: [-1.15, .4], t0: 15.35, t1: 16.5, ryDebut: 1.05, ryFin: 1.25 };
    S.retourB = { de: [.52, 1.55], a: [1.15, .4], t0: 15.45, t1: 16.6, ryDebut: -1.05, ryFin: -1.25 };
    S.marcheB = { de: [1.2, .2], a: [.52, 1.55], t0: 10.7, t1: 12.7, ryDebut: -.85, ryFin: -1.05 };

    // ---- bulles, pastilles, éclats
    S.bA = bulle(scene, 'ampoule'); S.bB = bulle(scene, 'code');
    S.vole = pastille(scene, 'Ça vole !', { largeur: 1.35 }); S.eclat = eclat(scene); S.eclat2 = eclat(scene); S.eclat3 = eclat(scene);

    // ---- caméra
    S.plans = {
      a0: { pos: [0, 2.75, 6.9], look: [0, .82, -.3] }, a1: { pos: [-.3, 2.6, 6.3], look: [0, .88, -.3] },
      b0: { pos: [1.05, 2.75, 8.7], look: [1.8, 1.12, -.2] }, b1: { pos: [.85, 2.7, 8.4], look: [1.75, 1.16, -.2] },
      c0: { pos: [-.3, 2.5, 7.6], look: [0, 1.55, .3] }, c1: { pos: [.3, 2.45, 7.2], look: [0, 1.55, .3] },
      d0: { pos: [.6, 2.6, 4.9], look: [0, .9, 0] }, d1: { pos: [-.3, 2.5, 4.6], look: [0, .92, 0] },
    };

    // ---- texte : titre, étiquettes des flux, cartes des enseignements
    const O = S.O = {};
    ctx.ov.standard('Apprendre par le <em>concret</em>');
    O.mat = ctx.ov.etiquette('Matière').css(ET); O.ene = ctx.ov.etiquette('Énergie', 'accent').css(ET); O.inf = ctx.ov.etiquette('Information').css({ ...ET, background: PAL.ciel[0], color: '#fff' });
    O.iMat = ctx.ov.etiquette('Matière : structure').css(ET); O.iEne = ctx.ov.etiquette('Énergie : batterie', 'accent').css(ET);
    O.iInf = ctx.ov.etiquette('Information : capteurs').css({ ...ET, background: PAL.ciel[0], color: '#fff' });
    const carte = (logo, h, heures, w, hc, x, y, large) => ctx.ov.el(
      `<img src="${LOGOS[logo].src}" alt="" style="height:${h}px;width:auto;display:block">` +
      `<div style="font-size:${large ? 86 : 66}px;font-weight:900;line-height:1;color:var(--encre)">${heures}</div>`,
      { left: x + 'px', top: y + 'px', width: w + 'px', height: hc + 'px', background: 'var(--carte)', borderRadius: '26px', boxShadow: '0 14px 36px rgba(0,0,0,.38)',
        display: 'flex', flexDirection: large ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: large ? '46px' : '14px', border: '4px solid #fff' });
    const niv = (html, x, y) => ctx.ov.el(html, { left: x + 'px', top: y + 'px', padding: '8px 26px', borderRadius: '40px', background: 'var(--accent)', color: 'var(--encre)', fontSize: '40px', fontWeight: 800 });
    const X0 = 1044; // logos agrandis (≈ +45 %) pour que leurs mentions se lisent à 5 m
    O.n1 = niv('En 1<sup>re</sup>', X0, 132);
    O.it = carte('it', 152, '3 h', 360, 290, X0, 200);
    O.plus = ctx.ov.el('+', { left: (X0 + 369) + 'px', top: '296px', fontSize: '72px', fontWeight: 900, color: 'var(--texte)', textShadow: '0 4px 14px rgba(0,0,0,.4)' });
    O.i2d = carte('i2d', 152, '9 h', 360, 290, X0 + 420, 200);
    O.n2 = niv('En Terminale', X0, 508);
    O.tle = carte('2i2d', 200, '12 h', 780, 240, X0, 576, true);
    O.cartes = [O.n1, O.it, O.plus, O.i2d, O.n2, O.tle];
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, plans, O, dr } = S; const camera = ctx.camera; const P = dr.parts;

    // ================= drone
    const V = vol(t); dr.root.position.set(V.x, V.y, V.z); dr.root.rotation.set(0, V.cap, V.roul);
    dr.eclater(ecl(t)); dr.helices(helice(t));
    // les pièces arrivent en tournant un peu (matière qui « se range »)
    const e = ecl(t); dr.pieces.forEach((p, i) => { p.rotation.x = e * .35 * Math.sin(i * 1.7 + t * 1.3) * (t < 5 ? 1 : 0); });
    P.coque.rotation.x = 0;
    const charge = clamp(sstep(2.2, 3.6, t) + sstep(16.5, 17, t) * 0) * (1 - .4 * pulse(t, 17, 17.3, 20.3, 20.8));
    P.batterie.material.emissiveIntensity = charge * (.55 + .25 * Math.sin(t * 6)) + .5 * pulse(t, 17.6, 18, 20, 20.4) * (.5 + .5 * Math.sin(t * 9));
    S.haloBat.material.opacity = charge * .55 + .4 * pulse(t, 17.6, 18, 20, 20.4);
    const info = sstep(3.0, 3.6, t);
    S.ledCarte.userData.set(info * (Math.sin(t * TAU * 2) > 0 ? 1 : .3)); S.haloInfo.material.opacity = info * .5 + .4 * pulse(t, 17.8, 18.2, 20, 20.4);
    P.capteur.material.emissiveIntensity = info * (.6 + .4 * Math.sin(t * 4));
    const mot = clamp(sstep(4.0, 4.5, t) - sstep(15.9, 16.6, t) + sstep(20.9, 21.3, t)) + .9 * pulse(t, 18.2, 18.6, 20, 20.4);
    S.moteursM.forEach(m => { m.emissive.setHex(PAL.accent); m.emissiveIntensity = mot * .35; });
    S.cible.material.opacity = .55 * pulse(t, 15.2, 15.7, 16.7, 17.3) + .3 * pulse(t, 0, .2, 3.4, 4.2);
    const droneW = dr.root.position.clone();

    // ================= sources : soleil sur les panneaux, éolienne, écran de code
    S.pv.reflet(.35 + .35 * (.5 + .5 * Math.sin(t * 2.2)));
    S.eol.tourner(-t * 2.4);
    S.pc.draw(t, { avance: clamp(.35 + t * .16), ok: sstep(3.3, 3.7, t) }, ecranCode);

    // ================= flux : visibles tant que l'objet se construit (0 → 5,6 s)
    const fx = 1 - sstep(4.9, 5.9, t);
    S.flux.forEach(f => {
      f.tm.opacity = .42 * fx;
      f.grains.forEach((g, i) => { const u = frac(t * .42 + i / f.grains.length + f.k * .13); const p = f.curve.getPointAt(u);
        g.position.copy(p); g.visible = fx > .01; const s = fx * sstep(0, .06, u) * (1 - sstep(.86, 1, u)); g.scale.setScalar(Math.max(.001, s));
        g.rotation.set(t * 2 + i, t * 1.4 + i * 2, 0); if (g.children[0]) g.children[0].material.opacity = .9 * s; });
    });

    // ================= élèves
    const joie1 = pulse(t, 4.7, 5.1, 6.4, 7.0), joie2 = pulse(t, 13.5, 13.8, 15.2, 15.8), joie3 = pulse(t, 22.1, 22.5, 26, 27);
    const hf = pulse(t, 12.8, 13.15, 13.55, 14.0), hop = Math.sin(prog(t, 13.1, 13.6) * Math.PI);
    const pBat = toW(P.batterie, 0, 0, 0), pCap = toW(P.capteur, 0, 0, 0);
    // A : près du stock de matière ; « dirige » les pièces, saute de joie, rejoint B
    A.pose(t, S.baseA); if (t > 15.35) A.marcher(t, S.retourA); else if (t > 10.5) A.marcher(t, S.marcheA); else if (t > 5.6) A.marcher(t, S.pasA);
    A.pencher(.12 * pulse(t, .3, .8, 3, 3.6) + .18 * pulse(t, 16.6, 17.2, 20.3, 21));
    A.pointer('d', droneW, pulse(t, .4, .9, 2.8, 3.3) + pulse(t, 7.2, 7.6, 8.8, 9.3)).pointer('d', pBat, pulse(t, 17.8, 18.2, 19.4, 19.9));
    A.poing('g', joie1).poing('d', joie1 * (1 - pulse(t, .4, .9, 2.8, 3.3)), .95).hanche('g', pulse(t, 6.8, 7.4, 10.2, 10.6));
    A.topeLa('d', S.meet.clone().add(v3(-.035, 0, 0)), hf).poing('g', joie2).poing('d', joie3 * .0 + joie2 * (1 - hf), .95);
    if (joie3 > 0) A.applaudir(t, joie3 * pulse(t, 22.1, 22.5, 23.8, 24.3)).poing('g', joie3 * sstep(23.8, 24.4, t), .95);
    A.regarder(droneW).regarder(v3(.3, 1.9, 6.2), pulse(t, 14.0, 14.4, 15.4, 15.8)).regarder(S.meet, hf).regarder(B.tete(), pulse(t, 12.2, 12.6, 12.9, 13.1));
    if (t > 8 && t < 9.4) A.hocher(t, pulse(t, 8, 8.2, 9, 9.4));
    A.sauter(Math.sin(prog(t, 5.0, 5.5) * Math.PI)).sauter(hop); A.sourire(clamp(joie1 + joie2 + joie3 + .35 * sstep(3, 4, t))).fin();
    // B : tape le code (flux d'information), exulte, rejoint A
    const tape = 1 - sstep(4.3, 4.6, t);
    B.pose(t, S.baseB); if (t > 15.45) B.marcher(t, S.retourB); else if (t > 10.7) B.marcher(t, S.marcheB); else if (t > 5.9) B.marcher(t, S.pasB);
    B.pencher(.14 * clamp(tape) + .18 * pulse(t, 16.6, 17.2, 20.3, 21));
    if (t < 10.4) B.taper(S.pc, t, clamp(tape));
    B.poing('d', joie1).poing('g', joie1, .9);
    B.topeLa('g', S.meet.clone().add(v3(.035, 0, 0)), hf).poing('d', joie2, .95).poing('g', joie2 * (1 - hf));
    B.pointer('g', pCap, pulse(t, 18.6, 19, 20, 20.4)).pointer('g', droneW, pulse(t, 7.6, 8, 9.2, 9.7)).hanche('d', pulse(t, 7.2, 7.7, 10.1, 10.5)); if (joie3 > 0) B.poing('d', joie3, .95);
    B.regarder(droneW, 1 - clamp(tape)).regarder(v3(.3, 1.9, 6.2), pulse(t, 14.1, 14.5, 15.5, 15.9)).regarder(S.meet, hf).regarder(A.tete(), pulse(t, 12.3, 12.7, 12.9, 13.1));
    B.sauter(Math.sin(prog(t, 5.1, 5.6) * Math.PI)).sauter(hop * .9).sauter(Math.sin(prog(t, 22.3, 22.8) * Math.PI)); B.sourire(clamp(joie1 + joie2 + joie3 + .3 * sstep(3, 4, t))).fin();

    // ================= caméra
    camShots(camera, t, [[0, plans.a0], [5.2, plans.a1], [6.0, plans.b0], [10.2, plans.b1], [10.9, plans.c0], [15.3, plans.c1], [16.1, plans.d0], [20.6, plans.d1], [21.6, plans.b0], [26, plans.b1]]);
    camDrift(camera, t, .02);

    // ================= bulles, pastilles, éclats (après la caméra)
    S.bA.montrer(t, .3, 2.6, A.tete(), camera, { dx: -.3, dy: .5 });
    S.bB.montrer(t, 1.0, 3.4, B.tete(), camera, { dx: -.32, dy: .5 });
    S.vole.montrer(t, 5.0, 9.6, droneW, camera, { dx: .62, dy: .42 });
    S.eclat.jouer(t, 3.55, v3(0, DY, 0), 1.2, .6);
    S.eclat2.jouer(t, 13.2, S.meet, .8);
    S.eclat3.jouer(t, 22.2, droneW, 1.0, .6);

    // ================= texte
    const E = (it, p, t0, t1, o) => it.suivre(p, camera, pulse(t, t0, t0 + .35, t1 - .4, t1), { ech: .7 + .3 * backOut(prog(t, t0, t0 + .4)), ...o });
    E(O.mat, v3(-2.6, .75, -.6), .45, 5.9, { dx: -90 }); E(O.ene, v3(-1.12, 1.45, -2.4), .75, 5.9); E(O.inf, v3(2.25, 1.35, -.05), 1.05, 5.9);
    E(O.iMat, toW(P.coque, 0, .05, 0), 17.6, 20.5, { dy: -60 });
    E(O.iEne, pBat, 18.0, 20.5, { dx: -300, dy: 40 });
    E(O.iInf, pCap, 18.4, 20.5, { dx: 320, dy: -10 });
    // cartes des enseignements : posées une à une (6 → 7,7 s), rangées à 10,6 s, reviennent à 21,6 s et restent
    const t0s = [6.0, 6.25, 6.6, 6.75, 7.1, 7.35];
    O.cartes.forEach((c, i) => {
      const sortie = sstep(10.25, 10.75, t) * (1 - sstep(21.4, 21.9, t));
      if (t < 21.4) { const u = prog(t, t0s[i], t0s[i] + .45); c.voir(clamp(u * 3) * (1 - sortie), { ech: .6 + .4 * backOut(u), dx: sortie * 60 }); }
      else { const u = prog(t, 21.5 + i * .12, 21.95 + i * .12); c.voir(clamp(u * 3), { ech: .6 + .4 * backOut(u) }); }
    });
    ctx.ov.intro(t);
  },
};
