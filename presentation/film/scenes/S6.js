// SI · S6 « Nos projets : des robots ! » — 30 s (5 min) · 20 s (3 min) · absente en 90 s
// Les 3 projets réels du lycée côte à côte sur une longue estrade de démonstration, chacun en action :
// robot SUIVEUR DE LIGNE (piste noire), robot LIVREUR (colis de A à B), robot ASSISTANT (visage écran, répond à un élève).
// Badges permanents : « 4 h en 1re · 6 h + 2 h de physique en Tle » et « Projet 12 h en 1re · 48 h en Tle → Grand oral ».
// Découpage (chaque coupe tombe sur un moment « fini ») :
//   0 –  5,6 s  plan large : les trois robots en action, étiquettes des noms ; le livreur arrive en B, colis récupéré
//  5,6 – 10     gros plan suiveur : il suit sa ligne, puis accélère (« Plus vite ! »), l'élève exulte
//  10 – 14,6    gros plan livreur : chargement en A, trajet, arrivée en B (« Livré ! »)
//  14,6 – 20    gros plan assistant : question, il réfléchit, répond, l'élève lui tapote la tête   ← coupe 3 min
//  20 – 30      plan large : le livreur apporte un colis au robot assistant (« Colis reçu, merci ! »), tout le monde applaudit
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, backOut, easeInOut, v3, toW, mat, mesh, box, group, canvasTex,
  makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN, hex, rgba } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { robot, piste } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { bulleTexte } from '../kit/extra/s56p_props.js';

const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
const lerpAngle = (a, b, u) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * u; };
const PW = 8.2, PD = 1.9, PH = .45; // estrade
const ZX = [-2.75, 0, 2.75];       // centres des 3 zones
// boucle du livreur (repère « dessus d'estrade ») : A (arrière gauche) → avant → B (arrière droite) → arrière → A
const BOUCLE = [[-.85, -.42], [-1.08, .08], [-.62, .55], [0, .64], [.62, .55], [1.08, .08], [.85, -.42], [0, -.6]];

/** Dessus de l'estrade : 3 zones, route pointillée du livreur, zones A et B, tapis de l'assistant. */
function texEstrade(courbe) {
  return canvasTex(2048, 476, (g, w, h) => {
    const k = w / PW, X = (x) => (x + PW / 2) * k, Z = (z) => (z + PD / 2) * k;
    g.fillStyle = hex(PAL.plateau); g.fillRect(0, 0, w, h);
    g.strokeStyle = rgba(PAL.vif, .1); g.lineWidth = 2; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // séparations de zones
    g.strokeStyle = hex(PAL.primaire); g.lineWidth = 8; g.setLineDash([26, 18]); [-1.37, 1.37].forEach(x => { g.beginPath(); g.moveTo(X(x), 12); g.lineTo(X(x), h - 12); g.stroke(); }); g.setLineDash([]);
    // route du livreur (pointillés) + zones A / B
    g.strokeStyle = hex(PAL.neutre); g.lineWidth = 20; g.setLineDash([30, 22]); g.beginPath();
    courbe.getSpacedPoints(120).forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.closePath(); g.stroke(); g.setLineDash([]);
    [['A', -.85, -.42], ['B', .85, -.42]].forEach(([s, x, z]) => { g.fillStyle = rgba(PAL.accent, .85); g.fillRect(X(x) - 70, Z(z) - 62, 140, 124);
      g.strokeStyle = hex(PAL.primaire); g.lineWidth = 6; g.strokeRect(X(x) - 70, Z(z) - 62, 140, 124);
      g.fillStyle = hex(PAL.primaire); g.font = '900 64px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(s, X(x) + (x < 0 ? -112 : 112), Z(z) + 22); });
    // tapis rond de l'assistant
    g.fillStyle = rgba(PAL.vif, .25); g.beginPath(); g.arc(X(2.6), Z(-.2), 150, 0, TAU); g.fill(); g.strokeStyle = rgba(PAL.vif, .6); g.lineWidth = 6; g.stroke();
  });
}

export default {
  id: 'S6',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [16, 34], ombre: { aire: 6, cible: [0, .5, -.4] }, soleil: [3, 8, 6] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 16 });

    // ---- estrade
    const est = S.est = group(scene, 0, 0, 0);
    mesh(box(PW, PH - .03, PD), mat(PAL.meuble), 0, (PH - .03) / 2, 0, est);
    mesh(box(PW + .04, .04, PD + .04), mat(PAL.accent), 0, PH - .03, 0, est).castShadow = false;
    // plaques frontales colorées (une par zone)
    ZX.forEach((x, i) => mesh(box(2.4, .2, .02), mat([PAL.primaire, PAL.vif, PAL.neutre][i]), x, .22, PD / 2 + .01, est).castShadow = false);
    const pod = S.pod = group(scene, 0, PH, 0);
    S.boucle = new THREE.CatmullRomCurve3(BOUCLE.map(([x, z]) => v3(x, 0, z)), true, 'catmullrom', .5);
    const top = mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: texEstrade(S.boucle), roughness: .75 }), 0, .002, 0, pod); top.rotation.x = -Math.PI / 2; top.castShadow = false;

    // ---- zone 1 : suiveur de ligne sur sa piste
    const z1 = group(pod, ZX[0], 0, .02);
    S.piste = piste([[-1.0, 0], [-.85, .42], [-.3, .58], [.3, .58], [.85, .42], [1.0, 0], [.85, -.42], [.3, -.56], [-.3, -.56], [-.85, -.42]], { parent: z1, largeur: .06, y: .006 });
    S.suiv = robot({ type: 'suiveur', parent: z1, echelle: 1.7 }); S.z1 = z1;
    // ---- zone 2 : livreur + piles de colis
    S.liv = robot({ type: 'livreur', parent: pod, echelle: 1.5 });
    const L = S.LB = S.boucle.getLength();
    const proche = (x, z) => { let bu = 0, bd = 1e9; for (let i = 0; i < 600; i++) { const p = S.boucle.getPointAt(i / 600); const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bu = i / 600; } } return bu * L; };
    S.sA = proche(-.85, -.42); S.sB = proche(.85, -.42); S.sAB = ((S.sB - S.sA) % L + L) % L; S.sBA = L - S.sAB;
    const carton = mat(COMMUN.carton), scotch = mat(0xe9dcb4);
    const colis = () => { const g = group(scene); mesh(box(.21, .15, .24), carton, 0, 0, 0, g); mesh(box(.212, .016, .05), scotch, 0, .076, 0, g).castShadow = false; return g; };
    S.P1 = colis(); S.P2 = colis(); S.P3 = colis();
    mesh(box(.21, .15, .24), carton, -1.18, .075, -.7, pod); mesh(box(.21, .15, .24), carton, 1.18, .075, -.7, pod);
    S.pileG = toW(pod, -1.18, .225, -.7); S.pileD = toW(pod, 1.18, .225, -.7);
    // chemin vers l'assistant (après B, demi-tour sur place)
    S.versAss = new THREE.CatmullRomCurve3([[.85, -.42], [1.25, -.36], [1.7, -.08], [2.05, .1]].map(([x, z]) => v3(x, 0, z)));
    // ---- zone 3 : robot assistant
    S.ass = robot({ type: 'assistant', parent: pod, x: 2.62, z: -.22, echelle: 1.85 });

    // ---- élèves (casting différent de S4/S5)
    S.E1 = eleve({ parent: scene, ...casting(6) });
    S.EA = eleve({ parent: scene, ...casting(0) });
    S.EB = eleve({ parent: scene, ...casting(4) });
    S.EC = eleve({ parent: scene, peau: 'caramel', cheveux: 'noir', coiffure: 'court', casque: PAL.accent, haut: PAL.habits[1], bas: PAL.pantalons[2], chaussures: PAL.primaire });
    S.base = { E1: { x: -2.45, z: -1.38, ry: .05 }, EA: { x: -.95, z: -1.32, ry: .08 }, EB: { x: .95, z: -1.32, ry: -.08 }, EC: { x: 4.3, z: .4, ry: 0 } };
    scene.updateMatrixWorld(true);
    const assW = toW(S.ass.root); S.base.EC.ry = Math.atan2(assW.x - S.base.EC.x, assW.z - S.base.EC.z) + .4;
    S.ass.root.rotation.y = Math.atan2(S.base.EC.x - assW.x, S.base.EC.z - assW.z) - .5; S.assRy = S.ass.root.rotation.y;

    // ---- budget : pas d'ombre portée pour les petits détails (robots, élèves, colis)
    const petit = new THREE.Vector3();
    scene.traverse(o => { if (!o.isMesh || !o.castShadow) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.getWorldScale(petit);
      if (o.geometry.boundingSphere.radius * Math.max(petit.x, petit.y, petit.z) < .075) o.castShadow = false; });
    // ---- niveau de détail : les plus petites pièces des robots sont masquées dans les plans larges (invisibles à cette distance)
    S.details = [];
    [S.suiv.root, S.liv.root, S.ass.root].forEach(r => r.traverse(o => { if (!o.isMesh || o.material.transparent) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.getWorldScale(petit);
      if (o.geometry.boundingSphere.radius * Math.max(petit.x, petit.y, petit.z) < .045) S.details.push(o); }));
    S.detailsEl = [];
    [S.E1, S.EA, S.EB, S.EC].forEach(E => E.head.traverse(o => { if (!o.isMesh) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < .02) S.detailsEl.push(o); }));
    // ---- bulles
    S.q1 = bulle(scene, 'question'); S.q2 = bulle(scene, 'question'); S.reflechit = bulle(scene, 'engrenage');
    S.dit1 = bulleTexte(scene, 'Bonjour !', { largeur: 2.4, queue: 'd' });
    S.dit2 = bulleTexte(scene, 'C\'est par là !', { largeur: 1.25, queue: 'd' });
    S.dit3 = bulleTexte(scene, 'Colis reçu !', { largeur: 2.4, queue: 'd' });
    S.vite = pastille(scene, 'Plus vite !', { largeur: 1.35 });
    S.livre = pastille(scene, 'Livré !', { largeur: 1.3 });
    S.livre1 = pastille(scene, 'Livré !', { largeur: 2.3 });
    S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- plans
    S.plans = {
      l0: { pos: [.5, 2.75, 10.1], look: [.5, .36, -.5] }, l1: { pos: [.65, 2.7, 9.8], look: [.5, .38, -.5] },
      a0: { pos: [-2.0, 2.15, 4.6], look: [-2.75, .5, -.5] }, a1: { pos: [-2.3, 2.1, 4.3], look: [-2.75, .52, -.5] },
      b0: { pos: [.55, 2.15, 4.7], look: [0, .52, -.5] }, b1: { pos: [.25, 2.1, 4.4], look: [0, .54, -.5] },
      c0: { pos: [2.5, 2.1, 4.7], look: [3.3, .74, -.15] }, c1: { pos: [2.75, 2.05, 4.4], look: [3.3, .76, -.15] },
      m0: { pos: [-1.0, 2.85, 9.9], look: [.5, .36, -.5] }, m1: { pos: [1.6, 2.8, 9.6], look: [.5, .38, -.5] },
    };

    // ---- texte : titre + badges (pastilles permanentes) + noms des projets
    const std = ctx.ov.standard('Nos projets : des <em>robots</em> !', null, { sous: true }); std.bande.el.style.height = '480px';
    S.badges = ctx.ov.pastilles([
      { html: '<b>4 h</b> en 1<sup>re</sup> · <b>6 h</b> + <b>2 h</b> de physique en T<sup>le</sup>', style: 'clair' },
      { html: 'Projet <b>12 h</b> en 1<sup>re</sup> · <b>48 h</b> en T<sup>le</sup> → Grand oral', style: 'accent' },
    ], { left: '96px', bottom: '84px', maxWidth: '1728px' });
    S.badges.items.forEach(it => it.css({ fontSize: '40px', padding: '10px 22px' }));
    const O = S.O = {};
    O.n1 = ctx.ov.etiquette('Robot suiveur de ligne', 'accent'); O.n2 = ctx.ov.etiquette('Robot livreur', 'accent'); O.n3 = ctx.ov.etiquette('Robot assistant', 'accent');
    Object.values(O).forEach(it => it.css({ fontSize: '40px', padding: '8px 24px' }));
  },

  update(t, ctx) {
    const S = ctx.S, { E1, EA, EB, EC, plans, O } = S; const camera = ctx.camera;

    // ================= zone 1 : suiveur (accélère à 7 s)
    const Lp = S.piste.longueur; const ds = .42 * t + .38 * rampe(t - 7.0, .8);
    const e = S.piste.en(ds / Lp), e2 = S.piste.en((ds + .08) / Lp);
    S.suiv.root.position.set(e.p.x, 0, e.p.z); S.suiv.root.rotation.y = e2.cap; S.suiv.rouler(ds); S.suiv.osciller(t, 1);
    S.suiv.capteurs(1, Math.sin(t * 9) > .55 ? 0 : Math.sin(t * 7 + 1) > .7 ? 2 : 1);
    const viteK = pulse(t, 7.0, 7.3, 9.6, 10);
    S.suiv.led(viteK > .2 ? viteK : (Math.sin(TAU * t * 2) > 0 ? .9 : .25), viteK > .2 ? PAL.accent : 0x4f9dff);
    const suivW = toW(S.suiv.root, 0, .25, 0);

    // ================= zone 2 : livreur
    const L = S.LB; let s, enAss = 0, spin = 0;
    if (t < 6) s = S.sA + S.sAB * sstep(-1.2, 4.4, t);
    else if (t < 11) s = S.sA + S.sAB + S.sBA * sstep(6, 9.2, t);
    else s = S.sA + L + S.sAB * sstep(11.2, 13.8, t);
    const bp = S.boucle.getPointAt(((s % L) + L) % L / L), btg = S.boucle.getTangentAt(((s % L) + L) % L / L);
    let px = bp.x, pz = bp.z, cap = Math.atan2(btg.x, btg.z);
    if (t > 21.0) { // demi-tour sur place en B, puis route vers l'assistant
      const c0 = S.versAss.getTangentAt(0); spin = sstep(21.0, 21.7, t); cap = lerpAngle(cap, Math.atan2(c0.x, c0.z), spin);
      enAss = easeInOut(prog(t, 21.7, 23.6)); if (enAss > 0) { const q = S.versAss.getPointAt(enAss), tg = S.versAss.getTangentAt(Math.min(enAss, .999)); px = q.x; pz = q.z; cap = Math.atan2(tg.x, tg.z); }
    }
    const roule = (t > -1 && t < 4.5) || (t > 6 && t < 9.3) || (t > 11.2 && t < 13.9) || (t > 21 && t < 23.7);
    S.liv.root.position.set(px, 0, pz); S.liv.root.rotation.y = cap; S.liv.rouler(s + enAss * 1.3 + spin * .3); S.liv.osciller(t, roule ? 1 : 0);
    const arrive = pulse(t, 4.4, 4.6, 5.4, 5.8) + pulse(t, 13.8, 14, 15, 15.4) + pulse(t, 23.6, 23.8, 30, 31);
    S.liv.led(arrive > .2 ? arrive : roule ? (Math.sin(TAU * t * 2) > 0 ? .9 : .25) : .2, arrive > .2 ? COMMUN.vertLed : 0x4f9dff);
    S.liv.ondes(t, roule ? .7 : 0);
    S.liv.colis.visible = t < 4.75 || (t >= 10.75 && t < 14.15) || t >= 20.75;
    const bacW = toW(S.liv.bac, 0, .2, 0), livW = toW(S.liv.root, 0, .5, 0);

    // ================= zone 3 : assistant (tête qui regarde, visage expressif)
    const joieA = clamp(.35 + pulse(t, 2.6, 3, 5, 5.5) * .6 + pulse(t, 17, 17.4, 20.2, 20.8) * .65 + pulse(t, 23.9, 24.3, 30, 31) * .65);
    S.ass.visage(t, joieA); S.ass.osciller(t, .3);
    const regardeLiv = pulse(t, 22.2, 22.8, 30, 31), parLa = pulse(t, 16.9, 17.3, 18.4, 18.9);
    S.ass.tete.rotation.y = .1 * (1 - regardeLiv) + regardeLiv * -.9 - parLa * 1.0 + .06 * Math.sin(t * 1.3);
    S.ass.tete.rotation.x = -.08 * Math.sin(t * 2.2) * pulse(t, 2.6, 2.9, 5, 5.3) + .12 * pulse(t, 15.7, 16, 16.8, 17.1) * Math.sin(t * 6) + .1 * pulse(t, 18.7, 18.9, 19.6, 19.9);
    S.ass.led(.18 + .12 * Math.sin(t * 3), PAL.accent);
    const teteAss = toW(S.ass.tete, 0, .1, 0); const parLaW = toW(S.ass.tete, 0, .3, 3);

    // ================= élèves
    const fete = pulse(t, 24.6, 25.1, 31, 32);
    // E1 (suiveur)
    E1.pose(t, S.base.E1); E1.pencher(.12);
    E1.pointer('d', suivW, pulse(t, .7, 1.1, 2.6, 3.0)).poing('g', pulse(t, 7.4, 7.8, 9.4, 9.9)).hanche('d', pulse(t, 5.6, 6, 7.2, 7.5));
    if (fete > 0) E1.applaudir(t, fete);
    E1.regarder(suivW).regarder(livW, fete * .6).sourire(clamp(.4 + pulse(t, 7.4, 7.8, 10, 10.5) + fete)); E1.sauter(Math.sin(prog(t, 7.6, 8.1) * Math.PI)); E1.fin();
    // EA (charge le colis en A)
    EA.pose(t, S.base.EA); EA.pencher(.1 + .28 * pulse(t, 9.3, 9.6, 10.8, 11.1));
    const prendA = pulse(t, 9.35, 9.7, 9.8, 10.1), poseA = pulse(t, 10.1, 10.5, 10.75, 11.1);
    EA.main('d', S.pileG.clone().add(v3(0, .02, .08)), prendA).main('d', bacW.clone().add(v3(0, .12, 0)), poseA);
    EA.pointer('g', livW, pulse(t, 1, 1.4, 3, 3.4)); if (fete > 0) EA.applaudir(t + .3, fete);
    EA.regarder(livW).regarder(S.pileG, prendA).sourire(clamp(.4 + pulse(t, 13.8, 14.2, 15, 15.4) + fete)); EA.fin();
    // EB (récupère en B)
    EB.pose(t, S.base.EB); EB.pencher(.1 + .28 * Math.max(pulse(t, 4.5, 4.8, 5.0, 5.3), pulse(t, 13.95, 14.2, 14.4, 14.7), pulse(t, 20.2, 20.5, 20.75, 21)));
    const prendB1 = pulse(t, 4.45, 4.75, 4.8, 5.1), leveB = pulse(t, 5.0, 5.3, 5.6, 5.9), poseB = pulse(t, 5.8, 6.1, 6.25, 6.6);
    const prendB2 = pulse(t, 13.85, 14.15, 14.2, 14.5), leveB2 = pulse(t, 14.4, 14.7, 15.2, 15.6), garde = sstep(15.4, 15.8, t) * (1 - sstep(20.1, 20.4, t)), recharge = pulse(t, 20.2, 20.5, 20.75, 21.1);
    EB.main('d', bacW.clone().add(v3(0, .1, 0)), Math.max(prendB1, prendB2)).main('d', EB.local(-.25, .85, .25), Math.max(leveB, leveB2), v3(-.8, -.3, -.2));
    EB.main('d', S.pileD.clone().add(v3(0, .1, .05)), poseB).main('d', EB.local(-.12, .3, .3), garde).main('d', bacW.clone().add(v3(0, .12, 0)), recharge);
    EB.poing('g', Math.max(leveB, leveB2) * .9); if (fete > 0) EB.applaudir(t + .6, fete);
    EB.regarder(livW).sourire(clamp(.4 + leveB + leveB2 + fete)); EB.sauter(Math.sin(prog(t, 14.5, 15.0) * Math.PI)); EB.fin();
    // EC (parle à l'assistant)
    EC.pose(t, S.base.EC); EC.pencher(.08);
    EC.saluer('d', t, pulse(t, 3.0, 3.4, 4.6, 5.0)).main('g', EC.local(.12, .62, .25), pulse(t, 15.6, 15.9, 16.6, 16.9)); // main au menton : « hmm ? »
    EC.main('d', teteAss.clone().add(v3(0, .12, 0)), pulse(t, 18.6, 19.0, 19.6, 20.0)); // tapote la tête du robot
    EC.pointer('d', parLaW, pulse(t, 17.4, 17.8, 18.3, 18.6)); if (fete > 0) EC.applaudir(t + .9, fete);
    EC.regarder(teteAss).regarder(parLaW, pulse(t, 17.2, 17.5, 18.2, 18.6)).regarder(livW, pulse(t, 22.3, 22.8, 24, 24.4))
      .sourire(clamp(.35 + pulse(t, 3, 3.4, 5, 5.4) + pulse(t, 17.8, 18.2, 20.2, 20.8) + fete)); if (t > 17.8 && t < 18.4) EC.hocher(t, pulse(t, 17.8, 18, 18.2, 18.4)); EC.fin();

    // ================= colis tenus en main
    const handA = EA.mainW('d'), handB = EB.mainW('d');
    S.P1.position.copy(t < 9.75 ? S.pileG.clone().add(v3(0, .075, 0)) : handA.clone().add(v3(0, -.04, 0))); S.P1.visible = t < 10.75;
    S.P1.rotation.y = .2;
    S.P2.visible = t >= 4.75; S.P2.position.copy(t < 6.2 ? handB.clone().add(v3(0, -.04, 0)) : S.pileD.clone().add(v3(0, .075, 0))); S.P2.rotation.y = -.15;
    S.P3.visible = t >= 14.15 && t < 20.75; S.P3.position.copy(handB.clone().add(v3(0, -.04, 0)));

    // ================= niveau de détail (plans larges)
    const loin = t < 5.75 || t > 20.75; S.details.forEach(o => { o.visible = !loin; }); S.detailsEl.forEach(o => { if (loin) o.visible = false; else if (o.geometry.boundingSphere.radius > .01) o.visible = true; }); // reflets des yeux : rétablis par pose()

    // ================= caméra
    camShots(camera, t, [[0, plans.l0], [5.0, plans.l1], [5.8, plans.a0], [9.8, plans.a1], [10.4, plans.b0], [14.3, plans.b1], [14.9, plans.c0], [20.15, plans.c1], [20.95, plans.m0], [31, plans.m1]]);
    camDrift(camera, t, .02);

    // ================= bulles, pastilles, étiquettes
    S.q1.montrer(t, .8, 2.7, EC.tete(), camera, { dx: -.35 });
    S.dit1.montrer(t, 2.6, 4.55, teteAss, camera, { dx: -1.1, dy: .55 });
    S.q2.montrer(t, 15.0, 16.6, EC.tete(), camera, { dx: -.48, dy: .05 });
    S.reflechit.montrer(t, 15.9, 17.1, teteAss, camera, { dx: -.45, dy: .22 });
    S.dit2.montrer(t, 17.1, 19.6, teteAss, camera, { dx: -.7, dy: .05 });
    S.dit3.montrer(t, 24.0, 28.4, teteAss, camera, { dx: -1.1, dy: .55 });
    S.vite.montrer(t, 7.0, 9.7, suivW, camera, { dx: .8, dy: .25 });
    S.livre1.montrer(t, 4.6, 5.6, bacW, camera, { dx: 1.1, dy: .5 });
    S.livre.montrer(t, 14.1, 15.5, bacW, camera, { dx: -.7, dy: .3 });
    S.eclat.jouer(t, 14.45, handB, .6); S.eclat2.jouer(t, 24.0, bacW.clone().add(v3(0, .15, 0)), .7);
    const large = pulse(t, -1, 0, 5.3, 5.7) + pulse(t, 20.9, 21.4, 31, 32);
    const zone = (i) => (i === 1 ? pulse(t, 6.0, 6.4, 9.8, 10.2) : i === 2 ? pulse(t, 10.6, 11, 14.2, 14.6) : pulse(t, 15.1, 15.5, 19.0, 19.35));
    const N = (it, p, k, t0) => it.suivre(p, camera, k, { ech: .8 + .2 * backOut(prog(t, t0, t0 + .4)) });
    // plans larges : noms sur la plaque frontale de chaque zone ; gros plans : au-dessus du robot
    const plaque = (i) => toW(S.est, ZX[i], .22, PD / 2 + .02);
    const N2 = (it, i, haut, t0, dxz = 0) => { const kl = large * sstep(t0, t0 + .4, t), kz = zone(i + 1);
      if (kl >= kz) it.suivre(plaque(i), camera, kl, { dy: 26, ech: .8 + .2 * backOut(prog(t, t0, t0 + .4)) }); else it.suivre(haut, camera, kz, { dx: dxz, ech: .8 + .2 * backOut(prog(t, t0, t0 + .4)) }); };
    N2(O.n1, 0, toW(S.z1, 0, .75, -.2), .6);
    N2(O.n2, 1, toW(S.pod, 0, .9, -.5), .85);
    N2(O.n3, 2, toW(S.ass.root, 0, .05, 0), 1.1, -330);

    ctx.ov.intro(t);
    S.badges.cascade(t, .95, .25);
  },
};
