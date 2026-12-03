// SI · S9 « Spécialité SI — Deviens ingénieur·e » — 30 s (5 min) · 20 s (3 min) · 15 s (90 s)
// Final : toute la promo réunie sur une estrade salue ; logo SI, lycée, QR code (visible dès 1,6 s → ≥ 13 s dans
// chaque format). Ola de saluts, confettis ; la fin s'apaise (boucle vers S1).
//   0 –  2 s  titre, logo SI, QR code « Revoir la présentation » ; la promo salue déjà
//   2 –  9 s  ola de saluts, sauts en cascade, confettis
//   9 – 15    poings levés ensemble (éclat), puis saluts                                  ← coupe 90 s (15 s)
//  15 – 20    applaudissements, on lève les yeux vers les derniers confettis                     ← coupe 3 min (20 s)
//  20 – 30    tout se calme : derniers saluts lents, caméra qui recule doucement ; image calme pour reboucler
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, easeOut, v3, toW,
  mat, mesh, box, cyl, group, prng, noShadow, makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, eclat } from '../kit/bubbles.js';

const SH = .12;   // hauteur du socle
const MARCHE = .3; // hauteur de la marche du 2e rang

export default {
  id: 'S9',

  async build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [13, 28], ombre: { aire: 3.6, cible: [0, .8, -.5] }, soleil: [3, 7.5, 6] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { socle: 2.7, socleH: SH, haloR: 12 });
    mesh(box(4.4, MARCHE, 1.0), mat(PAL.meuble), 0, SH + MARCHE / 2, -1.05, scene);
    mesh(box(4.44, .03, 1.04), mat(PAL.accent), 0, SH + MARCHE + .015, -1.05, scene).castShadow = false;

    // ---- toute la promo : 7 élèves (2 rangs), filles et garçons, carnations variées
    const rangs = [[-1.65, -1.05, 1], [-.55, -1.1, 3], [.55, -1.1, 0], [1.65, -1.05, 5], [-1.1, -.05, 4], [0, .0, 6], [1.1, -.05, 2]];
    S.E = rangs.map(([x, z, c], i) => { const E = eleve({ parent: scene, ...casting(c) }); E.head.children.forEach((m, k) => { if (k > 0) noShadow(m); });
      return { E, x, z, y: SH + (i < 4 ? MARCHE : 0), i }; });


    // ---- confettis (un seul maillage instancié, couleurs de la charte)
    const N = 150; const geo = new THREE.PlaneGeometry(.06, .035);
    S.conf = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); S.conf.frustumCulled = false; scene.add(S.conf);
    const R = prng(91); const cols = [PAL.accent, PAL.clair, PAL.vif, PAL.accentClair, PAL.trait];
    S.cf = []; for (let i = 0; i < N; i++) { S.conf.setColorAt(i, new THREE.Color(cols[i % cols.length]));
      S.cf.push({ x: (R() - .5) * 5.4, z: -1.6 + R() * 2.6, t0: 1.6 + R() * 15.5, v: .55 + R() * .4, sp: 2 + R() * 5, ph: R() * TAU, a: R() * TAU }); }
    S.m4 = new THREE.Matrix4(); S.q = new THREE.Quaternion(); S.e = new THREE.Euler(); S.p = new THREE.Vector3(); S.s = new THREE.Vector3();

    S.eclat = eclat(scene); S.idee = bulle(scene, 'ampoule'); S.coeur = bulle(scene, 'engrenage');

    S.plans = {
      a: { pos: [.29, 2.34, 8.16], look: [.2, 1.05, -.5] }, b: { pos: [.14, 2.21, 7.46], look: [.16, 1.08, -.5] },
      c: { pos: [.42, 2.51, 8.98], look: [.26, 1.05, -.5] }, d: { pos: [.6, 2.69, 9.8], look: [.3, 1.02, -.5] },
    };

    // ---- calque : titre, lycée, logo, QR code
    ctx.ov.standard('Spécialité SI — <em>Deviens ingénieur·e</em>', ['Voie générale', '1re et Terminale'], { lignesMax: 1 }); ctx.ov._std.sous.el.style.fontSize = '48px';
    S.logo = ctx.ov.logo('si', { x: 80, y: 44, h: 314 });
    // médaillon SI (PNG détouré, 497×479) affiché à 314 px de haut (< taille native : net) ; ombre portée douce
    S.logo.el.style.filter = 'drop-shadow(0 10px 22px rgba(0,0,0,.4))';
    let svg = null; try { svg = await (await fetch(new URL('../assets/qr/qr_si.svg', import.meta.url))).text(); svg = svg.slice(svg.indexOf('<svg')); } catch (e) { svg = null; }
    const T = 372; S.qr = ctx.ov.qr(svg || new URL('../assets/qr/qr_si.png', import.meta.url).href, { x: 1920 - 96 - (T + 44), y: 150, taille: T, legende: 'Revoir la<br>présentation' });
    S.qr.el.lastChild.style.fontSize = '40px'; S.qr.el.lastChild.style.lineHeight = '1.1'; S.qr.el.lastChild.style.textAlign = 'center';
    S.qr.css({ left: (1920 - 96 - S.qr.el.offsetWidth) + 'px' }); S.qr.el.style.transformOrigin = '50% 50%';
  },

  update(t, ctx) {
    const S = ctx.S; const camera = ctx.camera;
    const calme = sstep(20, 24, t); // tout s'apaise pour reboucler
    // ================= caméra d'abord : les élèves se tournent vers elle (lente ; le dernier plan recule doucement jusqu'à la fin)
    camShots(camera, t, [[0, S.plans.a], [9.0, S.plans.b], [15.0, S.plans.b], [20.0, S.plans.c], [31, S.plans.d]]);
    camDrift(camera, t, .015);

    // ================= promo
    const olaS = (i, t0) => pulse(t, t0 + i * .22, t0 + i * .22 + .35, t0 + i * .22 + 1.3, t0 + i * .22 + 1.7);
    const ordre = [4, 0, 1, 5, 2, 3, 6]; // ola de gauche à droite (rangs mélangés)
    const poing = pulse(t, 9.2, 9.55, 11.2, 11.7);
    S.E.forEach((q, k) => { const { E, x, z, y } = q; const i = ordre.indexOf(k);
      const cam = camera.position; const ry = Math.atan2(cam.x - x, cam.z - z) * .55;
      E.pose(t, { x, z, y, ry, calme: .7 });
      const d = k % 2 ? 'd' : 'g', g = d === 'd' ? 'g' : 'd';
      // saluts : en continu au début, ola, puis lents et de plus en plus rares (calme)
      const sal = clamp(pulse(t, .1 + k * .07, .5 + k * .07, 2.0, 2.5) + olaS(i, 2.4) + pulse(t, 12.0 + (k % 3) * .4, 12.4 + (k % 3) * .4, 14.6, 15.1) + pulse(t, 20.4 + k * .35, 20.9 + k * .35, 23.2 + k * .35, 24.3 + k * .35) * (k % 2 ? 1 : .0));
      E.saluer(d, t * lerp(1, .55, calme), sal * (1 - poing));
      E.poing(d, poing, 1).poing(g, poing, .95);
      const clap = clamp(pulse(t, 6.2 + k * .1, 6.5 + k * .1, 8.3, 8.8) * (k % 3 === 0 ? 1 : 0) + pulse(t, 15.4, 15.8, 18.6, 19.2) * (k % 2 ? 0 : 1));
      if (clap > 0) E.applaudir(t, clap * (1 - poing));
      E.hanche(g, clamp(pulse(t, 2.6, 3, 8.0, 8.6) * (k % 3 === 1 ? 1 : 0) + calme * (k % 4 === 1 ? .9 : 0)));
      // sauts en cascade
      E.sauter(Math.sin(prog(t, 4.4 + i * .2, 4.9 + i * .2) * Math.PI)); E.sauter(Math.sin(prog(t, 9.3 + (k % 3) * .06, 9.8 + (k % 3) * .06) * Math.PI) * .9);
      E.regarder(camera.position, 1 - pulse(t, 2.6, 3.0, 8.4, 9.0) * .8).regarder(S.E[(k + 3) % 7].E.tete(), pulse(t, 2.6, 3.0, 8.4, 9.0) * .8).regarder(v3(.9, 3.2, 1.5), pulse(t, 15.0, 15.6, 18.2, 19) * (k % 2 ? 1 : 0));
      E.sourire(.65 + .35 * clamp(poing + sal)).fin(); E.eyes.forEach(([, hl]) => { hl.visible = false; }); // budget : reflets d'yeux invisibles à cette distance
    });

    // ================= confettis : jaillissent de 1,6 à ~17 s, plus rien après 20 s (fin calme)
    const { m4, q, e, p, s } = S;
    S.cf.forEach((c, i) => { const age = t - c.t0; const H = 3.6; const vis = age > 0 && age < H / c.v;
      if (!vis) { s.set(0, 0, 0); m4.compose(p.set(0, -5, 0), q.identity(), s); S.conf.setMatrixAt(i, m4); return; }
      p.set(c.x + Math.sin(age * 1.6 + c.ph) * .22, H - age * c.v, c.z + Math.cos(age * 1.3 + c.ph) * .12);
      e.set(age * c.sp + c.a, age * c.sp * .7, c.ph); q.setFromEuler(e); s.set(1, 1, 1); m4.compose(p, q, s); S.conf.setMatrixAt(i, m4); });
    S.conf.instanceMatrix.needsUpdate = true;


    // ================= bulles / éclats
    const milieu = S.E[5].E; S.eclat.jouer(t, 9.45, milieu.tete().add(v3(0, .6, 0)), 2.2, .6);
    S.idee.montrer(t, 12.6, 15.4, S.E[1].E.tete(), camera, { dx: -.3 });
    S.coeur.montrer(t, 16.0, 18.8, S.E[3].E.tete(), camera, { dx: .3 });

    // ================= texte : titre, logo (0,4 s), QR (1,2 s → reste jusqu'au bout, immobile)
    ctx.ov.intro(t);
    S.logo.pop(t, .35, .5);
    const u = prog(t, 1.15, 1.6); S.qr.voir(clamp(u * 3), { ech: .7 + .3 * backOut(u) });
  },
};
