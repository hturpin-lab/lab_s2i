// SI · S5 « Soleil, cyclones, énergie : nos défis » — 25 s (5 min) · 15 s (3 min) · absente en 90 s
// La côte Est de La Réunion, stylisée : volcan qui fume, mornes verts, mer. Deux élèves sur un belvédère.
// Découpage (chaque coupe tombe sur un moment « fini ») :
//   0 –  4,3 s  plan large ensoleillé : la voiture électrique arrive sous l'ombrière solaire, les panneaux brillent,
//               l'éolienne tourne (étiquettes : énergie solaire, voiture électrique)
//   4 –  7,2    un cyclone arrive de la mer : ciel qui s'assombrit, palmiers qui plient ; l'éolienne s'arrête, pales
//               verticales, et SE COUCHE sur son berceau ; les élèves courent s'abriter sous l'ombrière
//   7 – 10      pluie, éclairs… puis le cyclone s'éloigne ; arc-en-ciel
//   9,8 – 11,2  l'éolienne se relève et redémarre (« Elle se relève ! »)
//  11,3 – 15    plan rapproché : la prothèse de main d'une élève (doigts motorisés) attrape une mangue    ← coupe 3 min
//  15 – 22      elle la relance en riant ; recharge solaire de la voiture (câble, jauge), pouce levé bionique
//  22 – 25      plan large final : la voiture repart vers l'éolienne, arc-en-ciel, volcan qui fume (tenue)
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, backOut, easeInOut, v3, toW, makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { panneauPV, voiture } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { ileReunion, cyclone, eolienneRabattable, ombriere, prothese, mangue, jauge } from '../kit/extra/s56p_props.js';

// intégrale d'une rampe lissée (vitesse 0 → 1 en a secondes) : donne une distance / un angle
const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
/** Enchaîne des déplacements marcher() : segs triés par t0. */
const parcours = (E, t, segs) => { let s = segs[0]; for (const q of segs) if (t >= q.t0) s = q; E.marcher(t, s); };
const OMEGA = 6 * Math.PI / 4.8; // vitesse du rotor : il s'arrête pile pales verticales (angle = 6π) à 5,3 s

export default {
  id: 'S5',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 32, fog: [45, 210], far: 300, ombre: { aire: 7, cible: [1, .5, -3] }, soleil: [14, 22, 10] }));
    const { scene } = ctx; const S = ctx.S;
    S.ile = ileReunion(scene, { route: .4 });
    scene.fog.color.set(PAL.ciel[2]); S.fogC = scene.fog.color.clone();
    S.cielC = new THREE.Color(0xffffff); S.merC = S.ile.mer.material.color.clone();

    // ---- énergie : champ solaire, ombrière + borne, éolienne anticyclonique
    S.pv = [];
    [[-7.5, -8.5], [-7.5, -11.2], [-7.5, -13.9], [-13.2, -9.2], [-13.2, -11.9]].forEach(([x, z], i) =>
      S.pv.push(panneauPV({ parent: scene, x, z, cols: 4, rangs: 1, pw: .55, ph: .9, incl: .42, echelle: 2.1, ry: .12 })));
    S.omb = ombriere({ parent: scene, x: -1, z: -3.2, w: 6, d: 3.2, h: 2.5 });
    S.eol = eolienneRabattable({ parent: scene, x: 10.6, z: -12.6, h: 9, pale: 3.4 });

    // ---- voiture électrique (avance vers +x) : arrivée sur la route puis place de l'ombrière ; départ vers l'éolienne
    S.auto = voiture({ parent: scene, l: 3.2, couleur: PAL.clair });
    S.chemin1 = new THREE.CatmullRomCurve3([[-21, -.35], [-13, -.35], [-8, -.45], [-5, -1.7], [-3, -3.05], [-.6, -3.2]].map(([x, z]) => v3(x, 0, z)));
    S.chemin2 = new THREE.CatmullRomCurve3([[-.6, -3.2], [1.8, -3.25], [4.3, -4.1], [5.4, -6.4], [5.6, -10.2], [5.4, -14]].map(([x, z]) => v3(x, 0, z)));
    S.L1 = S.chemin1.getLength(); S.L2 = S.chemin2.getLength();
    // route d'accès à l'éolienne (bande claire)
    const acces = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 9.6), new THREE.MeshStandardMaterial({ color: 0x8a8f86, roughness: 1 })); acces.rotation.x = -Math.PI / 2; acces.position.set(5.6, .03, -6.6); scene.add(acces);
    // câble de recharge (se déroule de la borne à la trappe)
    scene.updateMatrixWorld(true);
    S.auto.root.position.set(-.6, 0, -3.2); S.auto.root.updateMatrixWorld(true);
    S.trappe = toW(S.auto.root, -.2 * 3.2 / .9, .25 * 3.2 / .9, .215 * 3.2 / .9 + .04);
    S.omb.cable(S.omb.prise(), S.trappe, scene);

    // ---- cyclone
    S.cyc = cyclone(scene);

    // ---- deux élèves : A porte une prothèse de main (droite), B a une mangue
    S.A = eleve({ parent: scene, peau: 'brun', cheveux: 'noir', coiffure: 'queue', fille: true, manchesCourtes: true, haut: PAL.habits[6], bas: PAL.pantalons[1], chaussures: PAL.clair });
    S.B = eleve({ parent: scene, peau: 'dore', cheveux: 'brunFonce', coiffure: 'court', capuche: true, haut: PAL.habits[2], bas: PAL.pantalons[0], chaussures: PAL.clair });
    S.pro = prothese(S.A, 'd', { echelle: 1.3 });
    S.mangue = mangue({ parent: scene, echelle: 1.25 });
    // positions : belvédère → abri → face à face (plan rapproché) → B à la borne
    S.posA = { bel: [3.1, -1.5], abri: [1.4, -2.25], face: [2.35, -.95], borne: [2.1, -.6] };
    S.posB = { bel: [4.05, -2.05], abri: [1.5, -3.55], face: [3.35, -1.45], borne: [-2.75, -1.7] };

    // ---- bulles, pastilles, jauge
    S.oh = bulle(scene, 'exclamation', { taille: .62 });
    S.couche = pastille(scene, 'Elle se couche !', { largeur: 5.2 });
    S.releve = pastille(scene, 'Elle se relève !', { largeur: 5.2 });
    S.eclat = eclat(scene);
    S.jauge = jauge(scene, { largeur: 1.0 });

    // ---- plans
    S.plans = {
      w0: { pos: [6, 7, 22], look: [-1.5, .5, -14], fov: 46 }, w1: { pos: [5.4, 6.7, 20.6], look: [-1.3, .5, -14], fov: 46 },
      w2: { pos: [7.4, 7.2, 21.5], look: [0, 1.4, -15], fov: 46 }, w3: { pos: [7.0, 7, 20.8], look: [.2, 1.4, -15], fov: 46 },
      t0: { pos: [-.5, 7.2, 3.0], look: [6.8, .3, -13.5], fov: 44 }, t1: { pos: [0, 6.8, 2.2], look: [7.0, .5, -13.5], fov: 44 },
      c0: { pos: [2.45, 1.5, 2.75], look: [2.85, .98, -1.1], fov: 30 }, c1: { pos: [2.7, 1.48, 2.45], look: [2.85, .99, -1.1], fov: 30 },
      m0: { pos: [4.2, 3.0, 4.9], look: [-.6, .6, -2.9], fov: 34 }, m1: { pos: [3.7, 2.85, 4.4], look: [-.7, .62, -2.9], fov: 34 },
      f0: { pos: [7.5, 7.6, 22.5], look: [0, 1.2, -15], fov: 46 }, f1: { pos: [8.5, 9, 24.5], look: [0, 1.6, -16], fov: 46 },
    };

    // ---- texte
    const std = ctx.ov.standard('Soleil, cyclones, énergie : nos <em>défis</em>', ['Énergie', 'Climat', 'Mobilité', 'Santé']);
    // dégradé renforcé : le titre passe sur un décor chargé (feuillages)
    std.bande.el.style.height = '450px';
    std.bande.el.style.background = 'linear-gradient(to top, rgba(var(--bandeRGB), .97) 0%, rgba(var(--bandeRGB), .95) 58%, rgba(var(--bandeRGB), .72) 80%, rgba(var(--bandeRGB), 0) 100%)';
    const O = S.O = {};
    O.sol = ctx.ov.etiquette('Énergie solaire', 'accent'); O.auto = ctx.ov.etiquette('Voiture électrique', 'accent');
    O.cyc = ctx.ov.etiquette('Cyclone', 'sombre'); O.eol = ctx.ov.etiquette('Éolienne anticyclonique', 'accent');
    O.pro = ctx.ov.etiquette('Prothèse de main', 'accent'); O.rech = ctx.ov.etiquette('Recharge solaire', 'accent');
    Object.values(O).forEach(it => it.css({ fontSize: '40px', padding: '10px 26px' }));
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, plans, O, ile } = S; const camera = ctx.camera; const scene = ctx.scene;

    // ================= météo : ciel, lumière, vent, pluie, éclairs
    const orage = pulse(t, 4.0, 6.2, 9.0, 10.6), pluie = pulse(t, 5.8, 6.8, 9.0, 10.0), vent = pulse(t, 4.3, 6.0, 9.2, 10.6);
    const eclair = pulse(t, 7.5, 7.56, 7.64, 7.8) + .7 * pulse(t, 8.5, 8.56, 8.62, 8.8);
    ile.ciel.material.color.copy(S.cielC).lerp(new THREE.Color(0x55647a), orage * .85).multiplyScalar(1 + eclair * .5);
    scene.fog.color.copy(S.fogC).lerp(new THREE.Color(0x66758a), orage * .85);
    ile.mer.material.color.copy(S.merC).lerp(new THREE.Color(0x2b4266), orage * .8);
    ctx.hemi.intensity = lerp(1.55, .85, orage) + eclair * 1.6; ctx.sun.intensity = lerp(2.4, .45, orage); ctx.rim.intensity = .9 + eclair;
    ile.soleil.material.opacity = 1 - orage; ile.soleil.userData.halo.material.opacity = .55 * (1 - orage);
    ile.lave.emissiveIntensity = 1.2 + .3 * Math.sin(t * 2.3); ile.fumee(t, 1);
    ile.arc.material.opacity = .62 * sstep(9.8, 11.4, t);
    ile.palmiers.forEach(p => { p.g.rotation.z = vent * (.2 + .06 * Math.sin(t * 5 + p.i * 1.7)) + .015 * Math.sin(t * 1.3 + p.i); p.g.rotation.x = vent * .04 * Math.sin(t * 4 + p.i); });

    // cyclone : arrive de la mer (droite), passe au-dessus de la côte, repart vers l'arrière-pays
    const kc = sstep(3.8, 5.0, t) * (1 - sstep(9.6, 10.9, t));
    const cp = t < 7 ? v3(...[0, 1, 2].map(i => lerp([20, 22, -100][i], [9, 17, -48][i], sstep(3.8, 7, t))))
      : v3(...[0, 1, 2].map(i => lerp([9, 17, -48][i], [-30, 22, -110][i], sstep(8.8, 11, t))));
    S.cyc.poser(t, kc, cp, lerp(46, 58, sstep(3.8, 7, t)));
    S.cyc.pleuvoir(t, pluie * .7);

    // ================= énergie
    S.pv.forEach((p, i) => p.reflet((1 - orage) * (.22 + .5 * pulse(t, .6 + i * .25, 1.1 + i * .25, 2.4 + i * .25, 3.2 + i * .25) + .4 * pulse(t, 17.6, 18.2, 21, 21.8))));
    S.omb.toit.reflet((1 - orage) * (.2 + .5 * pulse(t, 17.4, 18, 21, 21.6)));
    // éolienne : s'arrête pales verticales, se couche, se relève, redémarre
    const rab = sstep(5.4, 7.2, t) - sstep(9.8, 11.2, t);
    S.eol.rabattre(rab); S.eol.tourner(-OMEGA * (t - rampe(t - 4.3, 1.0) + rampe(t - 11.2, 1.4)));

    // ================= voiture : arrivée (0 – 4,2 s), recharge, départ (22,2 – 25,2 s)
    let pos, tg, d;
    if (t < 22.2) { const u = clamp(t / 4.2); const s = 1 - (1 - u) * (1 - u); d = S.L1 * s; pos = S.chemin1.getPointAt(s); tg = S.chemin1.getTangentAt(Math.min(s, .999)); }
    else { const s = clamp(3.3 * rampe(t - 22.2, 1.2) / S.L2, 0, .999); d = S.L1 + S.L2 * s; pos = S.chemin2.getPointAt(s); tg = S.chemin2.getTangentAt(Math.max(.001, s)); }
    if (t >= 4.2 && t < 22.2) tg = v3(1, 0, -.02).normalize();
    S.auto.root.position.set(pos.x, 0, pos.z); S.auto.root.rotation.y = Math.atan2(-tg.z, tg.x); S.auto.rouler(d);
    S.auto.phares(.3 + .7 * orage);
    const autoW = toW(S.auto.root, 0, 2.1, 0);
    // recharge : câble (17,4 – 18,4), jauge (18,4 – 21,2), débranché (21,4 – 22)
    const cab = sstep(17.4, 18.4, t) * (1 - sstep(21.3, 21.9, t));
    S.omb.deroule(cab); const charge = sstep(18.4, 21.2, t);
    S.omb.ecran.userData.set(cab > .9 ? .55 + .45 * Math.sin(t * 5) : .25);

    // ================= élèves
    const tur = S.eol.sommet(); const ciel = cp.clone().setY(9);
    const mM = v3(2.85, 1.12, -.95); // point de rencontre (mangue tendue)
    // --- A (prothèse)
    A.pose(t, { x: S.posA.bel[0], z: S.posA.bel[1], ry: -.4 });
    parcours(A, t, [
      { de: S.posA.bel, a: S.posA.abri, t0: 5.0, t1: 6.3, ryDebut: -.4, ryFin: .9 },
      { de: S.posA.abri, a: S.posA.face, t0: 10.1, t1: 11.1, ryFin: .75 },
      { de: S.posA.face, a: S.posA.borne, t0: 16.2, t1: 17.0, ryDebut: .75, ryFin: -.6 },
    ]);
    const leve = pulse(t, 11.4, 11.9, 12.7, 13.0), prend = pulse(t, 12.9, 13.25, 13.75, 14.0), brandit = pulse(t, 13.7, 14.15, 15.05, 15.3) * (t < 15.4 ? 1 : 0);
    const lance = pulse(t, 15.05, 15.25, 15.45, 15.9), pouce = pulse(t, 19.2, 19.6, 21.0, 21.5);
    A.pointer('g', tur, pulse(t, .8, 1.2, 2.5, 2.9));
    A.main('d', A.local(-.24, .6, .34), leve).main('d', mM, prend).main('d', A.local(-.42, .78, .2), brandit, v3(-.8, -.3, -.2)).main('d', A.local(-.2, .7, .45), lance);
    A.main('d', A.local(-.18, .5, .28), pouce, v3(-.8, -.3, -.2));
    A.hanche('g', pulse(t, 11.4, 11.9, 15, 15.6) + pulse(t, 18.8, 19.3, 21.2, 21.6));
    A.regarder(tur, 1).regarder(ciel, pulse(t, 4.3, 4.6, 5.0, 5.3) + pulse(t, 6.4, 6.8, 9.6, 10.2) * .6)
      .regarder(toW(A.arms.d.el, 0, -.36, 0), pulse(t, 11.5, 11.9, 12.5, 12.9) + pulse(t, 13.4, 13.7, 14.1, 14.4)).regarder(B.tete(), pulse(t, 12.6, 12.9, 13.3, 13.6) + pulse(t, 14.4, 14.7, 16.0, 16.4))
      .regarder(autoW, pulse(t, 17, 17.5, 22, 22.6) * .8 + pulse(t, 1.8, 2.3, 3.8, 4.3) * .7);
    A.sourire(clamp(sstep(.5, 1.5, t) * .5 * (1 - orage) + pulse(t, 13.4, 13.9, 16.4, 17) + pouce + pulse(t, 10.6, 11, 12, 12.4) * .6)); if (t > 13.9 && t < 14.6) A.sauter(Math.sin(prog(t, 13.95, 14.45) * Math.PI));
    A.fin();
    S.pro.led(.35 + .65 * clamp(leve + prend + pouce + pulse(t, 11.4, 11.6, 13, 13.2)));
    if (pouce > .01) S.pro.pouce(pouce); else if (t < 13.3) S.pro.vague(t, pulse(t, 11.8, 12.0, 12.6, 12.9)); else S.pro.serrer(clamp(sstep(13.2, 13.45, t) * (1 - sstep(15.3, 15.45, t))) * .62);
    // --- B (mangue)
    B.pose(t, { x: S.posB.bel[0], z: S.posB.bel[1], ry: -.5 });
    parcours(B, t, [
      { de: S.posB.bel, a: S.posB.abri, t0: 5.1, t1: 6.6, ryDebut: -.5, ryFin: .2 },
      { de: S.posB.abri, a: S.posB.face, t0: 10.0, t1: 11.2, ryFin: -1.05 },
      { de: S.posB.face, a: S.posB.borne, t0: 16.1, t1: 17.4, ryDebut: -1.05, ryFin: 2.0 },
    ]);
    const offre = pulse(t, 12.35, 12.95, 13.35, 13.75), attrape = pulse(t, 15.35, 15.6, 16.0, 16.25);
    const prise = S.omb.prise(), trappe = S.trappe;
    const branche = pulse(t, 17.3, 17.6, 18.3, 18.6), debranche = pulse(t, 21.1, 21.35, 21.8, 22.0);
    const mainCable = prise.clone().lerp(trappe, sstep(17.6, 18.3, t) * (1 - sstep(21.35, 21.8, t)));
    B.pointer('d', S.pv[0].root.position.clone().setY(1.2), pulse(t, 2.0, 2.4, 3.6, 4.0));
    B.main('d', B.local(-.24, .1, .3), pulse(t, 11.2, 11.6, 12.3, 12.6)).main('d', mM.clone().add(v3(.07, -.04, .02)), offre);
    B.main('d', B.local(-.06, .35, .32), attrape).main('g', B.local(.06, .35, .32), attrape);
    B.main('d', mainCable, Math.max(branche, debranche, (t > 18.3 && t < 21.1) ? 0 : 0));
    if (pulse(t, 13.9, 14.2, 14.8, 15.1) > 0) B.applaudir(t, pulse(t, 13.9, 14.2, 14.8, 15.1));
    B.saluer('g', t, pulse(t, 22.2, 22.6, 24.2, 24.8));
    B.regarder(tur).regarder(S.pv[0].root.position, pulse(t, 1.8, 2.2, 3.6, 4)).regarder(ciel, pulse(t, 4.2, 4.5, 5.1, 5.4) + pulse(t, 6.6, 7, 9.6, 10.1) * .7)
      .regarder(A.mainW('d'), pulse(t, 11.4, 11.8, 15.6, 16)).regarder(prise.clone().lerp(trappe, .5), pulse(t, 17.2, 17.5, 18.5, 18.9) + debranche).regarder(autoW, pulse(t, 22.1, 22.5, 26, 27));
    B.sourire(clamp(sstep(.5, 1.5, t) * .5 * (1 - orage) + pulse(t, 13.4, 13.9, 16.5, 17) + pulse(t, 19.3, 19.8, 21.2, 21.8) + pulse(t, 22.2, 22.6, 26, 27)));
    if (t > 15.9 && t < 16.4) B.sauter(Math.sin(prog(t, 15.95, 16.35) * Math.PI), .03);
    B.fin();
    // --- mangue : dans la main de B → saisie par la prothèse → brandie → lancée à B → rattrapée
    let mg;
    const mainA = S.pro.prise(), mainsB = B.mainW('d').lerp(B.mainW('g'), .5).add(v3(0, .06, 0));
    if (t < 13.3) mg = B.mainW('d').add(v3(0, .05, 0));
    else if (t < 15.25) mg = mainA;
    else if (t < 15.65) { const u = prog(t, 15.25, 15.65); mg = mainA.clone().lerp(mainsB, u); mg.y += Math.sin(u * Math.PI) * .45; }
    else mg = mainsB;
    if (t > 16.1) mg = toW(B.spine, .14, .02, .12); // B la garde contre lui en marchant
    S.mangue.root.position.copy(mg); S.mangue.root.rotation.set(t > 15.25 && t < 15.65 ? (t - 15.25) * 14 : .2, .4, .1);

    // ================= caméra
    camShots(camera, t, [[0, plans.w0], [4.2, plans.w1], [5.0, plans.w2], [5.6, plans.w3], [6.2, plans.t0], [11.1, plans.t1], [11.7, plans.c0], [16.0, plans.c1], [16.9, plans.m0], [21.9, plans.m1], [22.9, plans.f0], [26, plans.f1]]);
    camDrift(camera, t, t < 11.5 || t > 22.5 ? .1 : .02);

    // ================= bulles, pastilles, étiquettes
    S.oh.montrer(t, 4.4, 5.7, B.tete(), camera, { dx: .3, dy: .45 });
    S.couche.montrer(t, 6.6, 9.3, S.eol.root.position.clone().add(v3(-4.5, 5.6, 0)), camera, { dx: 0, dy: 0 });
    S.releve.montrer(t, 10.0, 11.3, S.eol.root.position.clone().add(v3(-4.5, 4.4, 0)), camera, { dx: 0, dy: 0 });
    S.eclat.jouer(t, 13.45, mM.clone().add(v3(0, .12, .05)), .5, .5);
    S.jauge.montrer(t, pulse(t, 18.0, 18.4, 21.4, 21.8), charge, toW(S.auto.root, 0, 2.2, 0), camera, { dy: .25 });
    const E = (it, p, t0, t1, o) => it.suivre(p, camera, pulse(t, t0, t0 + .35, t1 - .35, t1), { ech: .75 + .25 * backOut(prog(t, t0, t0 + .4)), ...o });
    E(O.sol, v3(-10, 3.6, -11), .7, 4.3);
    E(O.auto, autoW, 1.6, 4.6);
    E(O.cyc, cp.clone().add(v3(-20, -9, 0)), 4.6, 7.2);
    E(O.eol, S.eol.root.position.clone().add(v3(-4.5, 2.2 + 4 * (1 - rab), 0)), 5.6, 9.8);
    E(O.pro, toW(A.arms.d.el, 0, -.3, 0), 11.6, 15.9, { dx: -250, dy: 10 });
    E(O.rech, toW(S.omb.root, -.5, 3.2, 0), 17.6, 21.6);

    ctx.ov.intro(t);
  },
};
