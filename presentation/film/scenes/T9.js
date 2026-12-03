// STI2D · T9 « STI2D — Le concret pour réussir » — 30 s (5 min) · 20 s (3 min) · 10 s (90 s)
// Final : la bande réunie salue, devant un petit coin de ville durable. Logo STI2D (carte officielle, en calque net), lycée, QR code.
// Le QR code est entièrement visible dès 1,4 s et reste immobile jusqu'à la fin (scannable) dans les trois formats.
// Découpage :
//   0 –  2 s  logo, lycée, QR code ; les six élèves saluent
//   2 –  6    le robot de course arrive et s'arrête devant la bande (clin d'œil aux projets)
//   6 – 10    tout le monde salue face caméra, calme                                   ← coupe 90 s
//  10 – 20    deuxième vague de saluts, la caméra recule doucement                        ← coupe 3 min
//  20 – 30    tombée du jour, salut final, plan qui se pose (reboucle sur T1)
import { THREE, clamp, lerp, sstep, pulse, prog, backOut, v3, toW, mat, mesh, cyl, makeStage, camShots, camDrift, glow, noShadow } from '../kit/core.js';
import { PAL } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { panneauPV, eolienne, batiment, arbre, robot } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { eclat } from '../kit/bubbles.js';
import { LYCEE } from '../kit/overlay.js';

const QR = new URL('../assets/qr/qr_sti2d.svg', import.meta.url).href;
const XS = [-3.15, -2.15, -1.15, -.15, .85];

export default {
  id: 'T9',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [14, 30], ombre: { aire: 4.4, cible: [-1.2, .6, -.6] }, soleil: [3, 7, 5] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 12, socle: 0 });
    // estrade ronde sous la bande
    mesh(cyl(3.0, 3.1, .12, 40), mat(PAL.plateau, { flatShading: false, roughness: .7 }), -1.2, .06, -.3, scene);
    mesh(cyl(3.14, 3.14, .03, 40), mat(PAL.accent, { flatShading: false }), -1.2, .015, -.3, scene);
    // décor : un coin de ville durable (rappel de T1)
    S.bat = [batiment({ parent: scene, x: -3.4, z: -2.4, w: .8, h: 1.7, d: .7, toit: 'vert', couleur: 0xffffff, seed: 4 }),
      batiment({ parent: scene, x: -2.3, z: -2.7, w: .7, h: 1.2, d: .6, toit: 'plat', couleur: PAL.clair, seed: 5 }),
      batiment({ parent: scene, x: .3, z: -2.5, w: .7, h: .9, d: .6, toit: 'pente', couleur: 0xffffff, seed: 6 })];
    S.pv = panneauPV({ parent: scene, x: -1.05, z: -2.3, cols: 3, rangs: 1, pw: .4, ph: .62, incl: .5 });
    S.eol = eolienne({ parent: scene, x: 1.45, z: -2.9, h: 2.4, pale: .8, ry: -.2 });
    [[-4.6, -1.4, 'palmier', 1.6], [2.3, -1.9, 'palmier', 1.4]].forEach(([x, z, type, h]) => noShadow(arbre({ parent: scene, x, z, type, h }).root));

    // ---- la bande réunie (six élèves, tout le casting)
    S.E = [0, 1, 2, 6, 5].map(i => eleve({ parent: scene, ...casting(i) }));
    S.base = S.E.map((e, i) => ({ x: XS[i], z: -.35 + Math.abs(i - 2) * .12 - .1 * (i % 2), ry: (i - 2) * -.06 + .12 }));
    // ---- le robot de course (projet STI2D) qui vient se garer devant
    S.robot = robot({ type: 'course', parent: scene, echelle: 1.6 });
    S.E.forEach(e => noShadow(e.head)); [S.robot.root, S.eol.root, S.pv.root].forEach(noShadow);
    S.eclat = eclat(scene);
    S.lumiere = glow(0xffe2a0, 3.5, scene); S.lumiere.position.set(-1.2, 1.4, .6);

    // ---- caméra : bande à gauche du cadre (le QR code occupe la droite)
    S.plans = {
      a0: { pos: [-.55, 1.85, 7.9], look: [-.45, 1.12, -.4] }, a1: { pos: [-.7, 1.82, 7.6], look: [-.45, 1.13, -.4] },
      b0: { pos: [-.3, 1.9, 8.0], look: [-.4, 1.11, -.4] }, b1: { pos: [-.5, 2.0, 8.4], look: [-.4, 1.1, -.4] },
    };

    // ---- texte : logo, lycée, QR code, mascotte
    ctx.ov.standard('STI2D — <em>Le concret</em> pour réussir');
    const O = S.O = {};
    O.logo = ctx.ov.logo('sti2d', { x: 96, y: 74, h: 196 });
    O.lycee = ctx.ov.el('Voie technologique', { left: '96px', top: '292px', padding: '10px 28px', borderRadius: '40px', font: '800 44px Inter,system-ui,sans-serif',
      background: 'rgba(var(--bandeRGB),.88)', border: '2px solid rgba(255,255,255,.35)', whiteSpace: 'nowrap', color: 'var(--texte)' });
    O.qr = ctx.ov.qr(QR, { x: 1436, y: 148, taille: 340, legende: 'Revoir la présentation' });
  },

  update(t, ctx) {
    const S = ctx.S, { E, O, plans } = S; const camera = ctx.camera;
    // caméra d'abord (les regards des élèves visent la caméra de CETTE image) : plan large qui recule très doucement
    camShots(camera, t, [[0, plans.a0], [9.5, plans.a1], [10.2, plans.b0], [31, plans.b1]]);
    camDrift(camera, t, .015);
    // lumière : tombée du jour douce à partir de 18 s
    const soir = sstep(18, 27, t);
    ctx.hemi.intensity = lerp(1.55, 1.05, soir); ctx.sun.intensity = lerp(2.4, 1.5, soir); ctx.sun.color.setHex(0xfff1dc).lerp(new THREE.Color(0xffc48a), soir);
    S.bat.forEach((b, i) => b.allumer(soir * (.7 + .1 * Math.sin(t * 2 + i))));
    S.pv.reflet(.25 + .15 * Math.sin(t * 1.3)); S.eol.tourner(-t * 1.6);
    S.lumiere.material.opacity = .18 + .1 * soir;

    // ---- robot de course : arrive de la droite, freine, LED verte, repart tout doucement à la fin
    const xR = lerp(5.5, -.9, sstep(2.2, 4.4, t)); const d = 6.4 * sstep(2.2, 4.4, t);
    S.robot.root.position.set(xR, .12, .42); S.robot.root.rotation.y = -Math.PI / 2 + .25 * sstep(4.0, 4.8, t); S.robot.rouler(d); S.robot.osciller(t, 1 - sstep(4.2, 4.8, t));
    S.robot.led(t < 4.4 ? (Math.sin(t * 14) > 0 ? .9 : .3) : .6 + .4 * Math.sin(t * 3), t < 4.4 ? PAL.accent : 0x3dff8a);
    const robW = toW(S.robot.root, 0, .2, 0);

    // ---- les élèves : saluts en vagues, calmes
    const cam = camera.position;
    E.forEach((e, i) => {
      const b = S.base[i]; e.pose(t, b);
      const c = i % 2 ? 'g' : 'd';
      const vague1 = pulse(t, .4 + i * .15, .8 + i * .15, 3.6 + i * .1, 4.2 + i * .1);
      const vague2 = pulse(t, 6.2 + i * .12, 6.6 + i * .12, 9.6, 10.6);
      const vague3 = pulse(t, 12.5 + i * .2, 13 + i * .2, 16.5, 17.2) + pulse(t, 23 + i * .15, 23.5 + i * .15, 31, 32);
      const regardeRobot = pulse(t, 3.2, 3.7, 5.6, 6.2);
      e.saluer(c, t + i * .4, clamp(vague1 + vague2 + vague3));
      if (i === 2) e.pointer('g', robW, pulse(t, 4.5, 4.9, 5.6, 6.0));
      if (i === 3) e.poing('d', pulse(t, 4.6, 5.0, 5.6, 6.0));
      if (i === 0 || i === 4) e.hanche(c === 'd' ? 'g' : 'd', 1);
      if (i === 1) e.main('d', e.local(-.1, .32, .3), pulse(t, 18, 18.5, 21, 21.5)).main('g', e.local(.1, .32, .3), pulse(t, 18, 18.5, 21, 21.5)); // mains jointes
      if (i === 4) e.applaudir(t, pulse(t, 4.6, 4.9, 5.6, 6.0));
      e.regarder(v3(cam.x, cam.y - .4, cam.z), 1 - regardeRobot).regarder(robW, regardeRobot);
      // entre deux vagues de saluts : on se regarde, on rit (jamais figé plus de 4 s)
      const voisin = E[i === 0 ? 1 : i - 1].tete(), cause = pulse(t, 17.6 + i * .35, 18.1 + i * .35, 19.6 + i * .35, 20.1 + i * .35);
      e.regarder(voisin, cause * (i === 1 ? 0 : 1));
      if (t > 20.4 && t < 22.6) e.hocher(t + i * .3, pulse(t, 20.4 + i * .1, 20.7 + i * .1, 22, 22.6) * .5);
      if (i % 2 === 0 && t > 9 && t < 10.6) e.hocher(t, pulse(t, 9, 9.3, 10, 10.6) * .6);
      e.sauter(Math.sin(prog(t, 4.6 + (i % 3) * .1, 5.1 + (i % 3) * .1) * Math.PI) * (i === 3 || i === 4 ? 1 : 0));
      e.sourire(clamp(.5 + .5 * clamp(vague1 + vague2 + vague3 + regardeRobot))).fin();
    });

    S.eclat.jouer(t, 4.45, robW.clone().add(v3(0, .2, 0)), .8);

    // ---- texte : logo + lycée + QR en premier ; le QR reste immobile ensuite
    O.logo.voir(clamp(prog(t, .25, .55) * 2), { ech: .8 + .2 * backOut(prog(t, .25, .7)) });
    O.lycee.voir(clamp(prog(t, .55, .85) * 2), { dx: -30 * (1 - clamp(prog(t, .55, 1.0))) });
    const kq = prog(t, .8, 1.3); O.qr.voir(clamp(kq * 2.5), kq < 1 ? { ech: .85 + .15 * backOut(kq) } : {});
    ctx.ov.intro(t);
  },
};
