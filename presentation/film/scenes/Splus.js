// SI · S+ « Le robot livreur, de l'idée au prototype » — 30 s (5 min seulement)
// Fil rouge en 6 étapes rapides (≈ 5 s chacune), suivies dans le sous-titre (étape en cours en jaune) :
//   0 –  5 s  1 Besoin     : un élève arrive chargé d'une pile de colis qui tangue ; « ? » puis l'idée (ampoule)
//   5 – 10    2 Croquis    : au tableau, le croquis du robot livreur se dessine trait par trait
//  10 – 15    3 Modèle 3D  : le robot apparaît en hologramme filaire au-dessus de la table et tourne
//  15 – 20    4 Programme  : on code ; le robot se pose et se matérialise (balayage), code téléversé
//  20 – 25    5 Test       : chargé d'un colis, il roule, détecte une main (stop), repart, arrive : « Ça marche ! »
//  25 – 30    6 Oral       : une élève présente le projet devant l'écran, les autres applaudissent (tenue jusqu'au bout)
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, backOut, easeInOut, v3, toW, mat, mesh, box, cyl, group, canvasTex, rrect,
  makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN, hex, rgba } from '../kit/palette.js';
import { salle } from '../kit/env.js';
import { table, tableau, portable, robot, mainLevee, fondTableau, ecranCode, ecranCAO, plante } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';

const ETAPES = ['Besoin', 'Croquis', 'Modèle 3D', 'Programme', 'Test', 'Oral'];
const DEBUTS = [0, 5.25, 10.2, 15.8, 20.2, 25.3]; // début de chaque étape = raccord de caméra correspondant
const parcours = (E, t, segs) => { let s = segs[0]; for (const q of segs) if (t >= q.t0) s = q; E.marcher(t, s); };

// ---- croquis du tableau : liste d'opérations dessinées une à une (+ point où se trouve la main)
const OPS = [
  [(d) => d.rect(200, 380, 430, 140), 415, 450], [(d) => d.rect(225, 270, 380, 105), 415, 320], [(d, g) => { g.strokeStyle = '#b07a3a'; d.rect(340, 180, 150, 90); }, 415, 225],
  [(d) => d.circ(285, 560, 50), 285, 560], [(d) => d.circ(545, 560, 50), 545, 560],
  [(d, g) => { g.strokeStyle = hex(PAL.vif); d.rect(632, 410, 40, 60); d.circ(652, 425, 9); d.circ(652, 455, 9); }, 652, 440],
  [(d, g) => { g.strokeStyle = hex(PAL.vif); d.arrow(720, 300, 610, 320); g.fillStyle = hex(PAL.vif); g.font = '600 34px Inter, system-ui, sans-serif'; g.fillText('bac', 730, 310); }, 740, 300],
  [(d, g) => { g.strokeStyle = hex(PAL.vif); d.arrow(740, 520, 680, 460); g.fillStyle = hex(PAL.vif); g.font = '600 34px Inter, system-ui, sans-serif'; g.fillText('capteur', 750, 540); }, 790, 530],
  [(d, g) => { g.fillStyle = rgba(PAL.accent, .9); g.fillRect(900, 200, 110, 90); g.fillStyle = hex(PAL.primaire); g.font = '900 54px Inter, system-ui, sans-serif'; g.fillText('A', 937, 264); }, 955, 245],
  [(d, g) => { g.setLineDash([18, 14]); d.line([[1010, 250], [1120, 280], [1170, 380], [1150, 480]]); g.setLineDash([]); }, 1120, 360],
  [(d, g) => { g.fillStyle = rgba(PAL.accent, .9); g.fillRect(1100, 490, 110, 90); g.fillStyle = hex(PAL.primaire); g.font = '900 54px Inter, system-ui, sans-serif'; g.fillText('B', 1137, 554); }, 1155, 535],
  [(d, g) => { g.strokeStyle = hex(COMMUN.rouge); g.lineWidth = 7; d.circ(1150, 535, 95); }, 1150, 450],
];
function dessinCroquis(g, w, h, n) {
  fondTableau(g, w, h, 'ROBOT LIVREUR · idée');
  const d = mainLevee(g, 17);
  for (let i = 0; i < Math.min(n, OPS.length); i++) { g.strokeStyle = hex(PAL.primaire); g.lineWidth = 5; OPS[i][0](d, g); }
}
/** Diapo de présentation (écran mural). */
function diapo(g, w, h) {
  g.fillStyle = hex(PAL.clair); g.fillRect(0, 0, w, h);
  g.fillStyle = hex(PAL.primaire); g.fillRect(0, 0, w, 120);
  g.fillStyle = '#fff'; g.font = '800 70px Inter, system-ui, sans-serif'; g.fillText('Mon robot livreur', 48, 86);
  g.fillStyle = hex(PAL.accent); g.fillRect(0, 120, w, 10);
  // robot dessiné (vue de côté)
  g.fillStyle = hex(PAL.robot); rrect(g, 70, 300, 360, 110, 14); g.fill(); g.fillStyle = hex(PAL.accent); g.fillRect(90, 220, 320, 80);
  g.fillStyle = hex(COMMUN.carton); g.fillRect(190, 160, 120, 70); g.fillStyle = hex(COMMUN.pneu); [140, 360].forEach(x => { g.beginPath(); g.arc(x, 430, 42, 0, TAU); g.fill(); });
  g.fillStyle = hex(PAL.vif); g.fillRect(430, 320, 26, 50);
  // étapes cochées
  g.font = '700 44px Inter, system-ui, sans-serif';
  ['Besoin', 'Croquis', 'Modèle 3D', 'Programme', 'Test'].forEach((s, i) => { const y = 200 + i * 66;
    g.fillStyle = '#25b46a'; g.beginPath(); g.arc(560, y - 15, 22, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(549, y - 15); g.lineTo(557, y - 6); g.lineTo(572, y - 25); g.stroke();
    g.fillStyle = PAL.css.encre; g.fillText(s, 600, y); });
  g.fillStyle = hex(PAL.primaire); rrect(g, 540, 510, 440, 54, 27); g.fill(); g.fillStyle = '#fff'; g.font = '800 34px Inter, system-ui, sans-serif'; g.fillText('Projet SI → Grand oral', 572, 548);
}

export default {
  id: 'Splus',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [13, 26], ombre: { aire: 4.8, cible: [-.4, .6, -.8] } }));
    const { scene } = ctx; const S = ctx.S;
    S.salle = salle(scene, { fenetreX: 2.3, etagere: false }); plante({ parent: scene, x: 3.9, z: -2.6 });

    // ---- table + repère « dessus »
    const T = S.T = { x: .4, z: -.4, top: .78 };
    table({ parent: scene, x: T.x, z: T.z, w: 2.7, d: 1.25, h: T.top });
    const sur = S.sur = group(scene, T.x, T.top, T.z);
    S.pc = portable({ parent: sur, x: -1.02, z: -.2, ry: -Math.PI / 2 + .3, ecran: ecranCAO });
    // ---- tableau blanc (croquis progressif) et écran mural (présentation)
    S.board = tableau({ parent: scene, x: -3.35, z: -.95, ry: .9, hauteur: 1.52, dessin: (g, w, h) => dessinCroquis(g, w, h, 0) });
    S.nTrait = 0;
    const ecran = group(scene, -1.3, 1.72, -3.14);
    mesh(box(2.3, 1.36, .06), mat(0x1a2433), 0, 0, 0, ecran);
    S.ecranOff = new THREE.MeshBasicMaterial({ map: canvasTex(512, 288, (g, w, h) => { g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h); g.strokeStyle = rgba(PAL.ecranTrait, .2); for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }), toneMapped: false });
    S.ecranOn = new THREE.MeshBasicMaterial({ map: canvasTex(1024, 576, diapo), toneMapped: false, transparent: true });
    S.ecran = mesh(new THREE.PlaneGeometry(2.18, 1.24), S.ecranOff, 0, 0, .035, ecran); S.ecran.castShadow = false;

    // ---- robot livreur : hologramme puis prototype
    const R = S.rob = robot({ type: 'livreur', parent: sur, echelle: 1.3 });
    R.colis.visible = false; R.halo.material.depthTest = true;
    S.holoM = new THREE.MeshBasicMaterial({ color: PAL.ecranTrait, wireframe: true, transparent: true, opacity: .9, toneMapped: false });
    S.mats = []; R.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(R.root.matrixWorld).invert();
    R.root.traverse(o => { if (o.isMesh && !o.material.transparent) { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).applyMatrix4(inv); S.mats.push({ o, m: o.material, h: c.y }); } });
    // socle lumineux de l'hologramme
    S.faisceau = mesh(new THREE.CylinderGeometry(.08, .42, .5, 20, 1, true), new THREE.MeshBasicMaterial({ color: PAL.vif, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), -.1, .25, -.05, sur);
    S.faisceau.castShadow = false;
    S.disque = mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ color: PAL.ecranTrait, transparent: true, opacity: 0, depthWrite: false }), -.1, .006, -.05, sur);
    S.disque.rotation.x = -Math.PI / 2; S.disque.castShadow = false;
    S.A = v3(.55, 0, .2); S.B = v3(-.55, 0, .2);

    // ---- colis : pile de 3 (portée par C2 puis posée), le haut de pile part dans le robot
    const carton = mat(COMMUN.carton), scotch = mat(0xe9dcb4);
    const colis = (parent, y, dx = 0, ry = 0) => { const g = group(parent, dx, y, 0); g.rotation.y = ry; mesh(box(.2, .15, .22), carton, 0, 0, 0, g); mesh(box(.202, .016, .05), scotch, 0, .076, 0, g).castShadow = false; return g; };
    S.pile = group(scene); S.p0 = colis(S.pile, .075); S.p1 = colis(S.pile, .225, .01, .2);
    S.top = colis(scene, 0, 0, 0);
    S.pileTable = toW(sur, 1.05, 0, -.02);

    // ---- élèves : C1 (idée, croquis, test), C2 (colis), C3 (code, présentation)
    S.C1 = eleve({ parent: scene, ...casting(1) });
    S.C2 = eleve({ parent: scene, ...casting(5) });
    S.C3 = eleve({ parent: scene, peau: 'clair', cheveux: 'auburn', coiffure: 'carre', fille: true, haut: PAL.habits[6], bas: PAL.pantalons[1], chaussures: PAL.clair });
    scene.updateMatrixWorld(true);
    const n = S.pc.normale(), pcW = toW(S.pc.root); S.C3pos = [pcW.x + n.x * .62, pcW.z + n.z * .62]; S.C3ry = Math.atan2(-n.x, -n.z);
    const bn = v3(Math.sin(.9), 0, Math.cos(.9)); const bc = toW(S.board.root); S.C1board = [bc.x + bn.x * .72, bc.z + bn.z * .72];

    // ---- bulles, pastilles
    S.q = bulle(scene, 'question'); S.idee = bulle(scene, 'ampoule'); S.code = bulle(scene, 'code');
    S.ouf = bulle(scene, (g) => { g.fillStyle = hex(PAL.primaire); g.font = '900 84px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Ouf !', 128, 150); }, { taille: .8 });
    S.upload = pastille(scene, 'Code téléversé', { largeur: .9 });
    S.stop = pastille(scene, 'Obstacle : stop !', { ok: false, largeur: .9 });
    S.ok = pastille(scene, 'Ça marche !', { largeur: 1.0 });
    S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- plans (un par étape)
    S.plans = {
      p1: { pos: [1.3, 2.6, 6.9], look: [.85, .55, -.6] }, p1b: { pos: [1.1, 2.55, 6.5], look: [.8, .57, -.6] },
      p2: { pos: [-1.6, 1.85, 2.75], look: [-3.25, 1.22, -.95] }, p2b: { pos: [-1.75, 1.83, 2.5], look: [-3.25, 1.24, -.95] },
      p3: { pos: [1.55, 1.75, 2.5], look: [-.15, .95, -.45] }, p3b: { pos: [1.3, 1.72, 2.25], look: [-.15, .97, -.45] },
      p4: { pos: [.75, 2.0, 3.0], look: [.2, .82, -.4] }, p4b: { pos: [.95, 1.95, 2.8], look: [.25, .84, -.4] },
      p5: { pos: [.95, 2.95, 3.05], look: [.3, .72, -.4] }, p5b: { pos: [.8, 2.9, 2.85], look: [.25, .74, -.4] },
      p6: { pos: [2.4, 2.1, 3.1], look: [-.95, 1.0, -1.9] }, p6b: { pos: [2.15, 2.05, 2.85], look: [-.95, 1.02, -1.9] },
    };

    // ---- texte : titre + sous-titre « suivi d'étapes »
    const std = ctx.ov.standard('Le robot livreur, de l\'idée au <em>prototype</em>', ETAPES.map((s, i) => `${i + 1}&nbsp;${s}`));
    S.spans = [...std.sous.el.children].filter(e => !e.classList.contains('sep')); S.etapeAff = -1;
    S.besoin = ctx.ov.etiquette('Besoin : livrer les colis', 'accent').css({ fontSize: '40px', padding: '10px 26px' });
    std.sous.css({ fontSize: '44px', gap: '10px 20px' });
  },

  update(t, ctx) {
    const S = ctx.S, { C1, C2, C3, plans, rob: R } = S; const camera = ctx.camera;
    let etape = 0; DEBUTS.forEach((d, i) => { if (t >= d) etape = i; });

    // ================= croquis (redessiné seulement quand un trait s'ajoute)
    const nT = Math.floor(clamp((t - 5.4) / 3.9) * OPS.length + (t > 9.3 ? 1 : 0));
    if (nT !== S.nTrait) { S.nTrait = nT; dessinCroquis(S.board.tex.userData.ctx, 1400, 800, nT); S.board.tex.needsUpdate = true; }
    const op = OPS[clamp(Math.floor(clamp((t - 5.4) / 3.9) * OPS.length), 0, OPS.length - 1)];
    const crayon = S.board.point(op[1] / 700 - 1 + .02 * Math.sin(t * 13), 1 - op[2] / 400 + .02 * Math.cos(t * 11), .14);

    // ================= écran du portable : CAO (étape 3), code (étape 4)
    if (t < 15.8) S.pc.draw(t, {}, ecranCAO);
    else S.pc.draw(t, { avance: clamp(.25 + (t - 15.8) / 2.4), ok: sstep(18.2, 18.5, t) }, ecranCode);
    // ================= écran mural : s'allume pour la présentation
    const on = sstep(25.2, 25.7, t); S.ecran.material = on > 0 ? S.ecranOn : S.ecranOff; S.ecranOn.opacity = on;

    // ================= robot : hologramme (10 – 15) → pose + matérialisation (15 – 17) → test (20 – 24)
    const holo = sstep(9.9, 10.5, t), pose = easeInOut(prog(t, 15.8, 16.5)), scan = prog(t, 16.5, 17.4);
    R.root.visible = holo > .001;
    const ryHolo = .6 + (Math.min(t, 15.8) - 10) * 1.15, ryFin = -Math.PI / 2 + TAU;
    const hPos = v3(-.1, .42 + .03 * Math.sin(t * 2), -.05);
    const xTest = S.A.x - .55 * sstep(20.9, 21.9, t) - .55 * sstep(22.8, 23.9, t);
    const p = t < 20 ? hPos.clone().lerp(S.A, pose) : v3(xTest, 0, S.A.z);
    R.root.position.copy(p); R.root.rotation.y = lerp(ryHolo, ryFin, pose);
    R.root.scale.setScalar(1.3 * (t < 10.5 ? backOut(prog(t, 9.9, 10.5)) : 1));
    const hScan = lerp(-.02, .4, scan);
    S.mats.forEach(q => { q.o.material = (t >= 16.5 && q.h < hScan) || t >= 17.4 ? q.m : S.holoM; });
    S.holoM.opacity = .85 * holo * (1 - sstep(17.1, 17.4, t)) + .1 * Math.sin(t * 9) * holo;
    const roule = (t > 20.9 && t < 21.9) || (t > 22.8 && t < 24.0);
    R.rouler(-xTest); R.osciller(t, roule ? 1 : 0);
    const stopK = pulse(t, 21.8, 21.95, 22.7, 22.9), okK = pulse(t, 23.9, 24.1, 30, 31), upK = pulse(t, 18.2, 18.4, 19.6, 19.9);
    if (stopK > .2) R.led(stopK, PAL.accent); else if (okK > .2 || upK > .2) R.led(Math.max(okK, upK) * (upK > .2 ? (Math.sin(t * 20) > 0 ? 1 : .3) : 1), COMMUN.vertLed); else R.led(t > 17 ? (roule ? (Math.sin(TAU * t * 2) > 0 ? .9 : .25) : .3) : 0, 0x4f9dff);
    R.ondes(t, pulse(t, 21.2, 21.5, 22.6, 22.9));
    R.colis.visible = t >= 20.75;
    S.faisceau.material.opacity = .16 * holo * (1 - sstep(15.8, 16.3, t)); S.faisceau.visible = S.faisceau.material.opacity > .002;
    S.disque.material.opacity = .45 * holo * (1 - sstep(15.8, 16.3, t)) * (.8 + .2 * Math.sin(t * 6)); S.disque.visible = S.disque.material.opacity > .002;
    const robW = toW(R.root, 0, .3, 0), bacW = toW(R.bac, 0, .16, 0);

    // ================= C2 : arrive chargé (pile qui tangue), pose la pile ; charge le robot ; tope-là
    const porte = 1 - sstep(3.3, 3.8, t), tangue = pulse(t, -1, 0, 2.6, 3.4);
    C2.pose(t, { x: 2.2, z: -.3, ry: -1.45 });
    parcours(C2, t, [{ de: [3.9, 1.6], a: [2.2, -.3], t0: -1.2, t1: 3.0, ryDebut: -2.3, ryFin: -1.5 }, { de: [2.2, -.3], a: [1.0, .6], t0: 18.8, t1: 19.8, ryFin: -.35 }, { de: [1.0, .6], a: [-1.25, .5], t0: 25.0, t1: 26.5, ryFin: 2.93 }]);
    C2.pencher(.08 * Math.sin(t * 4.5) * tangue + .25 * pulse(t, 3.2, 3.6, 3.8, 4.2) + .3 * pulse(t, 19.9, 20.2, 20.6, 20.9));
    const stackHands = C2.local(0, .28, .36);
    const pileW = vPile(t, S, C2, porte, tangue, stackHands);
    C2.main('d', pileW.clone().add(v3(-.13, .12, 0)), porte).main('g', pileW.clone().add(v3(.13, .12, 0)), porte);
    C2.main('d', S.pileTable.clone().add(v3(-.12, .15, 0)), pulse(t, 3.3, 3.6, 3.8, 4.2)).main('g', S.pileTable.clone().add(v3(.12, .15, 0)), pulse(t, 3.3, 3.6, 3.8, 4.2));
    C2.main('d', C2.local(-.05, .74, .2), pulse(t, 4.3, 4.6, 5.0, 5.4));                  // s'essuie le front : « ouf ! »
    const topPile = toW(S.pile, 0, .375, 0);
    C2.main('d', topPile.clone().add(v3(0, .09, 0)), pulse(t, 19.8, 20.0, 20.05, 20.3)).main('d', bacW.clone().add(v3(0, .1, 0)), pulse(t, 20.2, 20.5, 20.7, 21));
    const tope = pulse(t, 24.2, 24.5, 24.8, 25.2), meet = v3(.22, 1.74, .64);
    C2.topeLa('g', meet.clone().add(v3(.035, 0, 0)), tope);
    const fete = pulse(t, 28.2, 28.6, 31, 32); if (fete > 0) C2.applaudir(t + .4, fete);
    C2.regarder(robW).regarder(pileW, pulse(t, -1, 0, 3.4, 3.9)).regarder(meet, tope).regarder(toW(S.ecran), pulse(t, 25.2, 25.8, 31, 32));
    C2.sourire(clamp(pulse(t, 4.4, 4.8, 5.6, 6) + pulse(t, 10.5, 11, 14, 14.6) * .6 + okK + fete)); C2.sauter(Math.sin(prog(t, 24.35, 24.85) * Math.PI)); C2.fin();
    // la pile (et le colis du haut)
    S.pile.position.copy(pileW); S.pile.rotation.set(0, porte ? .1 : 0, .1 * Math.sin(t * 4.5) * tangue);
    if (t < 19.95) { S.top.position.copy(toW(S.pile, .015 * Math.sin(t * 5) * tangue * 3, .375, 0)); S.top.rotation.set(0, .35, .12 * Math.sin(t * 4.5 + .6) * tangue); }
    else { S.top.position.copy(C2.mainW('d').add(v3(0, -.04, 0))); S.top.rotation.set(0, -.2, 0); }
    S.top.visible = t < 20.75;

    // ================= C1 : idée → tableau (croquis) → table (main-obstacle) → public
    C1.pose(t, { x: -.55, z: .62, ry: .5 });
    parcours(C1, t, [{ de: [-.55, .62], a: S.C1board, t0: 4.3, t1: 5.3, ryFin: .9 + Math.PI }, { de: S.C1board, a: [-1.55, .35], t0: 9.6, t1: 10.7, ryFin: .5 }, { de: [-1.55, .35], a: [-.55, .68], t0: 19.4, t1: 20.4, ryFin: .15 }, { de: [-.55, .68], a: [-1.5, .65], t0: 25.0, t1: 25.8, ryFin: -1.6 }, { de: [-1.5, .65], a: [-2.25, -.85], t0: 25.8, t1: 26.8, ryFin: 2.39 }]);
    const dessine = pulse(t, 5.3, 5.5, 9.3, 9.6), main = pulse(t, 21.0, 21.4, 22.6, 22.95);
    C1.pencher(.32 * main);
    C1.main('d', crayon, dessine);
    C1.main('g', toW(S.sur, -.45, .1, .2), main, v3(.6, -.6, -.2));
    C1.topeLa('d', meet.clone().add(v3(-.035, 0, 0)), tope); if (fete > 0) C1.applaudir(t, fete);
    C1.pointer('d', pileW, pulse(t, 1.0, 1.4, 2.4, 2.8)).main('g', C1.local(.08, .64, .22), pulse(t, .5, .8, 1.6, 2.0));
    C1.regarder(pileW).regarder(crayon, dessine).regarder(toW(S.sur, -.1, .5, -.05), pulse(t, 10.2, 10.6, 14.8, 15.4)).regarder(robW, pulse(t, 15.3, 15.7, 24.4, 24.8)).regarder(meet, tope).regarder(toW(S.ecran), pulse(t, 25.2, 25.8, 31, 32));
    C1.sourire(clamp(pulse(t, 2.8, 3.2, 4.4, 5) + pulse(t, 10.5, 11, 14.6, 15) * .7 + okK + fete)); C1.sauter(Math.sin(prog(t, 24.4, 24.9) * Math.PI)); C1.fin();

    // ================= C3 : code (CAO puis programme) → présente devant l'écran
    C3.pose(t, { x: S.C3pos[0], z: S.C3pos[1], ry: S.C3ry });
    parcours(C3, t, [{ de: S.C3pos, a: [-3.7, -2.6], t0: 19.0, t1: 20.4, ryFin: .6 }, { de: [-3.7, -2.6], a: [.15, -2.45], t0: 24.2, t1: 26.0, ryFin: -.35 }]);
    const tape = pulse(t, 9.9, 10.3, 14.6, 15.0) + pulse(t, 15.8, 16.1, 18.2, 18.6) + pulse(t, 5.2, 5.6, 9, 9.4) * .6;
    C3.pencher(.18 * clamp(tape)); C3.taper(S.pc, t, clamp(tape));
    const presente = pulse(t, 26.0, 26.4, 31, 32);
    C3.pointer('g', toW(S.ecran, -.3, .1, 0), presente * (.6 + .4 * pulse(t, 26.3, 26.7, 27.6, 28.1) + .4 * pulse(t, 29, 29.4, 31, 32))).main('d', C3.local(-.2, .35, .3), presente * (1 - pulse(t, 28.0, 28.3, 28.9, 29.2)));
    C3.saluer('d', t, pulse(t, 28.0, 28.3, 28.9, 29.2)); C3.poing('d', pulse(t, 18.4, 18.7, 19.4, 19.8));
    const bravo = pulse(t, 24.1, 24.4, 24.75, 24.95); if (bravo > 0) C3.applaudir(t, bravo);
    C3.regarder(robW, pulse(t, 15.4, 15.8, 17.2, 17.6) + pulse(t, 20.5, 21, 24, 24.6)).regarder(v3(.6, 1.5, 2.5), presente * (1 - pulse(t, 26.3, 26.7, 27.6, 28.1)));
    C3.sourire(clamp(pulse(t, 18.3, 18.7, 19.8, 20.4) + okK + presente)); C3.fin();

    // ================= caméra
    camShots(camera, t, [[0, plans.p1], [4.85, plans.p1b], [5.25, plans.p2], [9.6, plans.p2b], [10.2, plans.p3], [15.25, plans.p3b], [15.8, plans.p4], [19.6, plans.p4b], [20.2, plans.p5], [24.6, plans.p5b], [25.3, plans.p6], [31, plans.p6b]]);
    camDrift(camera, t, .02);

    // ================= bulles, pastilles, étiquettes
    S.q.montrer(t, .5, 2.6, C1.tete(), camera, { dx: -.3 });
    S.idee.montrer(t, 2.7, 4.6, C1.tete(), camera, { dx: -.3 });
    S.ouf.montrer(t, 4.1, 4.95, C2.tete(), camera, { dx: -.55, dy: .15 });
    S.code.montrer(t, 16.0, 17.8, C3.tete(), camera, { dx: .3 });
    S.upload.montrer(t, 18.3, 19.9, robW, camera, { dx: -.55, dy: .35 });
    S.stop.montrer(t, 21.95, 22.8, robW, camera, { dx: .15, dy: .5 });
    S.ok.montrer(t, 24.1, 25.4, robW, camera, { dx: .1, dy: .4 });
    S.eclat.jouer(t, 24.6, meet, .6); S.eclat2.jouer(t, 17.4, robW.clone().add(v3(0, .05, 0)), .6);
    S.besoin.suivre(pileW.clone().add(v3(0, .35, 0)), camera, pulse(t, 1.0, 1.4, 4.9, 5.2), { ech: .8 + .2 * backOut(prog(t, 1.0, 1.4)) });

    // ================= texte : titre + étape en cours
    ctx.ov.intro(t);
    if (etape !== S.etapeAff) { S.etapeAff = etape;
      S.spans.forEach((sp, i) => { sp.style.color = i === etape ? PAL.css.accent : ''; sp.style.opacity = i > etape ? '.72' : '1'; sp.style.fontWeight = i === etape ? '800' : ''; }); }
  },
};

/** Position monde de la pile de colis : dans les bras de C2 (qui tangue), puis sur la table. */
function vPile(t, S, C2, porte, tangue, mains) {
  const p = S.pileTable.clone(); if (porte <= 0) return p;
  const enMain = mains.clone().add(v3(0, -.08 + .02 * Math.sin(t * 9) * tangue, 0));
  return p.lerp(enMain, porte);
}
