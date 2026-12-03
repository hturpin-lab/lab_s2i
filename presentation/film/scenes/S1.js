// SI · S1 « Et si c'était toi qui inventais demain ? » — 20 s (5 min) · 15 s (3 min) · 10 s (90 s)
// Première image du film : une élève fait apparaître d'un geste trois objets du quotidien (smartphone, vélo électrique,
// drone) sur des socles holographiques ; ils s'ouvrent en vue éclatée façon plan d'ingénieur (traits d'axe, cotes).
// Découpage (chaque coupe tombe sur un moment « fini ») :
//   0 –  1,4 s  geste : étincelles de la main vers les socles, les trois objets « poppent » (plan large)
//   1,4 –  3    ils flottent et tournent doucement
//   3 –  4,6    vue éclatée en cascade + traits d'axe ; 4,4 : les cotes se tracent
//   4,8 –  7,9  plan rapproché sur l'éclaté ; un élève arrive par la droite, épaté (« ! »)
//   7,9 – 10    tout se réassemble (éclats), les deux élèves lèvent le poing          ← coupe 90 s à 10 s
//  10 – 15      le drone s'envole, fait le tour de la tête de l'élève (il se baisse, rit), revient ; écran du smartphone
//               allumé, roues du vélo qui tournent ; tout est revenu au calme à 14,6     ← coupe 3 min à 15 s
//  15 – 20,6    la caméra s'élève : nouvel éclaté, lent, qui tient (cotes + traits d'axe)
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, smoother, v3, toW, glow, makeStage, camShots, camDrift, noShadow } from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { drone } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, eclat } from '../kit/bubbles.js';
import { smartphoneEclate, veloEclate, traitsAxe, cote, socleHolo, anneauScan } from '../kit/extra/s123_blueprint.js';

const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
/** Éclatement : 3 fenêtres (1re ouverture, réassemblage, éclaté final) décalées de `d` selon l'objet. */
const kEclat = (t, d, fin = 1) => backOut(prog(t, 3.0 + d, 3.85 + d), 1.1) * (1 - sstep(7.9 + d * .5, 8.6 + d * .5, t)) + fin * sstep(15.6 + d, 17.2 + d, t);

export default {
  id: 'S1',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [11, 30], ombre: { aire: 4.4, cible: [0, .7, -.5] }, soleil: [2.5, 7.5, 5] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 13 });

    // ---- trois socles holographiques et leurs objets (chacun dans un groupe « flotteur »)
    S.obj = [
      { x: -1.42, z: -.62, y: 1.42, r: .42, t0: -.05, ry: -.62 }, // smartphone (s'éclate vers la gauche, loin du vélo)
      { x: .02, z: -1.35, y: 1.2, r: .8, t0: .18, ry: .2 },        // vélo
      { x: 1.32, z: -.6, y: 1.45, r: .5, t0: .4, ry: -.35 },  // drone
    ].map((q, i) => ({ ...q, i, socle: socleHolo({ parent: scene, x: q.x, z: q.z, r: q.r, hCone: q.y - .1 }), fl: new THREE.Group() }));
    S.obj.forEach(q => { q.fl.position.set(q.x, q.y, q.z); scene.add(q.fl); });
    const [P, V, D] = S.obj;
    P.o = smartphoneEclate({ parent: P.fl, echelle: 5.4 }); P.h = .155 * 5.4;
    V.o = veloEclate({ parent: V.fl, echelle: .95, x: 0, y: -.02 }); V.h = .95 * .95; V.o.root.position.y = -.45;
    D.o = drone({ parent: D.fl, echelle: 1.85, envergure: .5 }); D.h = .35;
    // traits d'axe (pointillés, repère de chaque objet) + cotes
    P.axe = traitsAxe(P.o.root, P.o.pieces, { tiret: .005, vide: .0035, prolonge: .006 });
    V.axe = traitsAxe(V.o.root, V.o.pieces, { tiret: .035, vide: .022, prolonge: .03 });
    D.axe = traitsAxe(D.o.root, D.o.pieces, { tiret: .018, vide: .012, prolonge: .015 });
    P.cote = cote(P.fl, v3(-.24, -.42, 0), v3(-.24, .42, 0), '155', { normale: v3(-1, 0, 0), decal: .05, h: .19 });
    V.cote = cote(V.fl, v3(-.81, -.52, .08), v3(.81, -.52, .08), '1700', { normale: v3(0, -1, 0), decal: .05, h: .19 });
    D.cote = cote(D.fl, v3(-.53, .3, .0), v3(.53, .3, .0), '500', { normale: v3(0, 1, 0), decal: .06, h: .19 });
    // anneaux de balayage (apparition « scannée »)
    S.obj.forEach(q => { q.scan = anneauScan(scene, q.r * 1.05); q.scan.root.position.set(q.x, 0, q.z); });

    // ---- élèves : elle fait apparaître les objets ; il arrive ensuite par la droite
    S.F = eleve({ parent: scene, peau: 'fonce', cheveux: 'noir', coiffure: 'afro', fille: true, haut: PAL.habits[6], bas: PAL.pantalons[1], chaussures: PAL.clair });
    S.G = eleve({ parent: scene, peau: 'dore', cheveux: 'brunFonce', coiffure: 'court', lunettes: true, haut: PAL.habits[2], bas: PAL.pantalons[0], chaussures: PAL.clair, bande: PAL.clair });
    S.baseF = { x: -2.2, z: .5, ry: 1.62 };
    S.marcheG = { de: [4.3, 1.6], a: [2.35, 1.0], t0: 4.7, t1: 6.2, ryFin: -1.3 };

    // ---- étincelles du geste (main → objet) et lueur de la main
    S.trail = S.obj.map(() => { const g = glow(PAL.accentClair, .5, scene); g.renderOrder = 12; return g; });
    S.mainG = glow(PAL.accentClair, .6, scene);
    S.eclats = S.obj.map(() => eclat(scene));
    S.idee = bulle(scene, 'ampoule'); S.wow = bulle(scene, 'exclamation'); S.rire = bulle(scene, 'eclair', { taille: .5 });

    // ---- vol du drone (10 → 14,6 s) : tour de la tête de l'élève puis retour
    S.vol = new THREE.CatmullRomCurve3([
      [1.32, 1.45, -.6], [1.55, 1.95, -.35], [2.0, 2.2, .1], [2.9, 2.1, .7], [2.85, 2.02, 1.5], [2.1, 2.06, 1.55], [1.75, 2.05, .9], [1.55, 1.8, -.1], [1.32, 1.45, -.6],
    ].map(p => v3(...p)), false, 'catmullrom', .5);

    // ---- plans
    S.plans = {
      a0: { pos: [.15, 2.0, 7.0], look: [.1, .8, -.5], fov: 32 }, a1: { pos: [.05, 1.92, 6.5], look: [.1, .82, -.5], fov: 32 },
      b0: { pos: [.55, 1.75, 5.0], look: [.1, 1.02, -.9] }, b1: { pos: [.2, 1.75, 4.8], look: [-.05, 1.02, -.9] },
      c0: { pos: [-.05, 2.0, 6.9], look: [.1, .8, -.4], fov: 32 },
      d0: { pos: [.2, 1.85, 6.6], look: [2.05, 1.25, .3] }, d1: { pos: [0, 1.9, 6.4], look: [2.0, 1.2, .3] },
      e0: { pos: [.3, 2.8, 7.4], look: [.1, .76, -.5], fov: 32 }, e1: { pos: [-.3, 3.4, 7.2], look: [.15, .72, -.5], fov: 32 },
    };

    ctx.ov.standard('Et si c\'était <em class="c">toi</em> qui inventais <em>demain</em> ?');
  },

  update(t, ctx) {
    const S = ctx.S, { F, G, plans } = S; const camera = ctx.camera; const [P, V, D] = S.obj;

    // ================= objets : apparition, flottement, éclaté
    S.obj.forEach((q, i) => {
      const k = pop(t, q.t0, .55); const vis = k > .001;
      q.fl.visible = vis; q.fl.scale.setScalar(Math.max(.001, k));
      q.fl.position.set(q.x, q.y + Math.sin(t * 1.25 + i * 2.1) * .035, q.z);
      q.fl.rotation.y = q.ry + Math.sin(t * .42 + i * 1.7) * .22 + (i === 1 ? .12 * Math.sin(t * .3) : 0);
      q.socle.allumer(sstep(q.t0 - .2, q.t0 + .2, t) * (.85 + .15 * Math.sin(t * 3 + i)));
      const u = prog(t, q.t0 - .05, q.t0 + .75); q.scan.root.position.y = lerp(.1, q.y + q.h * .7, u); q.scan.voir(Math.sin(u * Math.PI) * .9);
    });
    const kP = kEclat(t, 0), kV = kEclat(t, .3), kD = kEclat(t, .6, 0); // le drone (qui vient de voler) reste assemblé dans l'éclaté final
    P.o.eclater(kP * .6); V.o.eclater(kV); D.o.eclater(kD); // smartphone : éclaté plus compact (ne touche pas le vélo)
    P.axe.maj(clamp(kP)); V.axe.maj(clamp(kV)); D.axe.maj(clamp(kD));
    const kc = sstep(4.35, 5.1, t) * (1 - sstep(7.7, 8.0, t)) + sstep(16.6, 17.6, t);
    P.cote.voir(kc); V.cote.voir(sstep(4.55, 5.3, t) * (1 - sstep(7.7, 8.0, t)) + sstep(16.9, 17.9, t)); D.cote.voir(sstep(4.75, 5.5, t) * (1 - sstep(7.7, 8.0, t)) + sstep(17.2, 18.2, t));
    // smartphone : l'écran s'allume ; vélo : les roues tournent pendant l'intermède
    P.o.allumer(sstep(10.3, 10.8, t) + .25 * sstep(.2, .8, t) * (1 - sstep(10.3, 10.8, t)));
    V.o.rouler(rampe(t - 10.4, 1) * 1.6 - rampe(t - 13.6, 1) * 1.6);

    // ================= drone : hélices, vol
    const vol = prog(t, 10.2, 14.6), enVol = pulse(t, 10.0, 10.4, 14.4, 14.9);
    D.o.helices(t * 6 + rampe(t - 9.9, .5) * 40 - rampe(t - 14.4, .5) * 40);
    if (t > 10.2 && t < 14.6) {
      const u = smoother(vol); const p = S.vol.getPointAt(u), tg = S.vol.getTangentAt(u);
      D.fl.position.copy(p); D.fl.position.y += Math.sin(t * 5) * .015;
      D.fl.rotation.set(.22 * enVol, Math.atan2(tg.x, tg.z) + Math.PI, Math.sin(t * 3) * .05 * enVol);
    } else D.fl.rotation.x = D.fl.rotation.z = 0;
    const droneW = D.fl.position.clone();

    // ================= élèves
    const ph = (q) => q.fl.position.clone();
    const geste = 1 - sstep(1.4, 2.1, t);
    const cible = ph(P).lerp(ph(D), sstep(.05, 1.25, t)).add(v3(0, .25, 0));
    const joie = pulse(t, 8.55, 8.9, 10.2, 10.8), rire = pulse(t, 11.4, 11.8, 13.6, 14.2), fin = sstep(17.6, 18.3, t);
    // F (elle)
    F.pose(t, S.baseF); F.pencher(.04 - .05 * geste);
    F.topeLa('d', cible, geste).pointer('g', ph(V).add(v3(0, .25, 0)), pulse(t, 5.6, 6.1, 7.2, 7.7));
    F.poing('d', joie).poing('g', joie * .8, .9).applaudir(t, rire * .8).hanche('d', fin).hanche('g', fin * (1 - pulse(t, 18.6, 19, 30, 31)));
    F.pointer('g', droneW, pulse(t, 18.6, 19.0, 30, 31));
    F.regarder(cible, geste).regarder(ph(V).add(v3(0, .2, 0)), pulse(t, 2, 2.5, 8.6, 9)).regarder(G.tete(), pulse(t, 8.7, 9.1, 9.9, 10.3) + pulse(t, 13.4, 13.8, 14.6, 15))
      .regarder(droneW, pulse(t, 10.4, 10.9, 13.3, 13.7)).regarder(ph(D), pulse(t, 17.6, 18.2, 30, 31));
    F.sauter(Math.sin(prog(t, 8.75, 9.3) * Math.PI)); F.sourire(clamp(.35 + joie + rire + fin * .6 + sstep(.3, .9, t) * .3)).fin();
    // G (lui) : arrive, s'étonne, lève le poing, se fait « survoler » par le drone
    G.pose(t, { x: S.marcheG.de[0], z: S.marcheG.de[1], ry: -1.3 }); G.marcher(t, S.marcheG);
    const baisse = pulse(t, 11.5, 11.9, 12.6, 13.0);
    G.pencher(.06 + .38 * baisse, -.12 * baisse);
    G.main('d', toW(G.spine, -.12, .66, .16), pulse(t, 6.4, 6.7, 7.3, 7.7) + baisse * .9); // main sur la tête : « waouh » / se protège
    G.poing('g', joie).poing('d', joie * (1 - baisse), .9).pointer('g', droneW, pulse(t, 10.4, 10.8, 11.3, 11.6) + pulse(t, 13.7, 14.0, 14.9, 15.3));
    G.regarder(ph(D).lerp(ph(V), .4), sstep(5.6, 6.2, t)).regarder(droneW, pulse(t, 10.2, 10.6, 14.6, 15)).regarder(F.tete(), pulse(t, 8.7, 9.1, 9.9, 10.3)).regarder(ph(V), pulse(t, 15.6, 16.2, 30, 31));
    if (t > 7.2 && t < 7.9) G.hocher(t, pulse(t, 7.2, 7.35, 7.7, 7.9));
    G.sauter(Math.sin(prog(t, 8.8, 9.35) * Math.PI)); G.sourire(clamp(sstep(6.0, 6.6, t) * .5 + joie + rire * 1.2 + fin * .5)).fin();
    // étincelles : de la main vers chaque socle, juste avant l'apparition
    const main = F.mainW('d');
    S.mainG.position.copy(main); S.mainG.material.opacity = geste * (.55 + .25 * Math.sin(t * 9)); S.mainG.scale.setScalar(.35 + .12 * Math.sin(t * 7));
    S.obj.forEach((q, i) => { const u = prog(t, q.t0 - .42, q.t0 + .02); const s = S.trail[i];
      const p = main.clone().lerp(v3(q.x, q.y, q.z), smoother(u)); p.y += Math.sin(u * Math.PI) * .35; s.position.copy(p);
      s.material.opacity = Math.sin(u * Math.PI) * .95; s.visible = u > 0 && u < 1; s.scale.setScalar(.32 + .2 * Math.sin(u * Math.PI)); });

    // ================= caméra
    camShots(camera, t, [[0, plans.a0], [4.6, plans.a1], [4.9, plans.b0], [7.7, plans.b1], [7.95, plans.c0], [10.1, plans.c0], [10.5, plans.d0], [14.7, plans.d1], [15.4, plans.e0], [21, plans.e1]]);
    camDrift(camera, t, .02);

    // ================= bulles, éclats
    S.idee.montrer(t, .5, 2.6, F.tete(), camera, { dx: -.3 });
    S.wow.montrer(t, 6.0, 7.6, G.tete(), camera, { dx: .3 });
    S.rire.montrer(t, 12.5, 14.1, G.tete(), camera, { dx: .3 });
    S.eclats.forEach((e, i) => e.jouer(t, 8.45 + i * .15, S.obj[i].fl.position, .9 + i * .15));

    ctx.ov.intro(t);
  },
};
