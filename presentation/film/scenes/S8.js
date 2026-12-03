// SI · S8 « Des métiers qui changent le monde » — 35 s (5 min) · 25 s (3 min) · 15 s (90 s)
// Un mur de 7 alvéoles « secteurs » s'allume ; devant, quatre lycéen·nes se changent (tour sur soi, éclat) en
// professionnel·les : cartes métiers qui se retournent sous chacun·e, mini-saynètes 3D derrière.
// Découpage :
//   0 –  5 s  plan large : les 7 secteurs s'allument un à un (étiquettes) ; les élèves regardent, montrent
//   5 – 10,2  1re vague : tour sur soi → tenues ; cartes : ingénieur·e énergies renouvelables, ingénieur·e
//             aéronautique, ingénieur·e biomédical·e, roboticien·ne (éolienne, maquette d'avion, ECG, bras robot)
//  10,2 – 15  2e vague : chef·fe de projet, expert·e cybersécurité, chercheur·se, technicien·ne supérieur·e
//             (bâtiment qui pousse, cadenas qui se ferme, microscope, engrenage)           ← coupe 90 s (15 s)
//  15 – 22,6  plans rapprochés sur les saynètes (étiquettes au-dessus des têtes)
//  22,6 – 25  retour aux cartes, tout le monde salue                                    ← coupe 3 min (25 s)
//  25 – 35    plan large : le mur s'illumine en vague, « Et toi, demain ? »
// « De bac +2 à bac +8 » reste affiché en sous-titre toute la scène.
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, easeOut, easeInOut, v3, toW,
  mat, mesh, box, cyl, group, canvasTex, glow, noShadow, makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN, hex, rgba } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { eolienne, batiment, portable } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat, ICONES } from '../kit/bubbles.js';
import { casqueChantier, gilet, blouse, casqueAudio, lunettesProtection, avion, tablette, cle, microscope, moniteurECG, brasRobot, machine, cadenasEcran } from '../kit/extra/s789_metiers.js';

const XS = [-1.56, -.52, .52, 1.56];   // places des quatre élèves (x), z = ZP
const ZP = .9;
const T1 = 5.0, T2 = 10.2;             // changements de tenue (vague 1, vague 2)
const SECTEURS = [ // [nom (html), x, y du mur, icône] — 3 alvéoles en haut, 4 en bas (rien sous le badge filière)
  ['Énergie', -2.0, 3.63, 'energie'], ['Transports et<br>aéronautique', 0, 3.63, 'avion'], ['Santé', 2.0, 3.63, 'sante'],
  ['Robotique et<br>industrie', -3.0, 2.25, 'robot'], ['Numérique et<br>cybersécurité', -1.0, 2.25, 'cyber'], ['Bâtiment et<br>environnement', 1.0, 2.25, 'batiment'], ['Recherche', 3.0, 2.25, 'recherche'],
];
const VAGUE1 = [['Énergie', 'Ingénieur·e<br>énergies renouvelables'], ['Transports et aéronautique', 'Ingénieur·e<br>aéronautique'], ['Santé', 'Ingénieur·e<br>biomédical·e'], ['Robotique et industrie', 'Roboticien·ne']];
const VAGUE2 = [['Bâtiment et environnement', 'Chef·fe<br>de projet'], ['Numérique et cybersécurité', 'Expert·e<br>cybersécurité'], ['Recherche', 'Chercheur·se'], ['Robotique et industrie', 'Technicien·ne<br>supérieur·e']];
const MURZ = -2.6;

/** Icônes des secteurs (canvas 512, sur fond d'alvéole). */
function iconeSecteur(g, w, type) {
  const c = w / 2, P = hex(PAL.primaire), A = hex(PAL.accent), C = hex(PAL.clair), V = hex(PAL.vif);
  g.fillStyle = P; g.fillRect(0, 0, w, w);
  g.strokeStyle = rgba(PAL.trait, .25); g.lineWidth = 2; for (let i = 0; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  g.save(); g.translate(c, c - 78); g.scale(.82, .82); g.lineCap = 'round'; g.lineJoin = 'round';
  const L = (pts, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  if (type === 'energie') { g.fillStyle = A; g.beginPath(); g.arc(-30, -10, 60, 0, TAU); g.fill(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; L([[-30 + Math.cos(a) * 78, -10 + Math.sin(a) * 78], [-30 + Math.cos(a) * 100, -10 + Math.sin(a) * 100]], A, 12); }
    g.fillStyle = C; g.beginPath(); [[70, -60], [30, 20], [62, 20], [40, 100], [110, 0], [76, 0], [98, -60]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
  if (type === 'avion') { g.rotate(-.5); g.fillStyle = C; g.beginPath(); g.ellipse(0, 0, 120, 22, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-10, -10); g.lineTo(-50, -100); g.lineTo(-20, -100); g.lineTo(40, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-10, 10); g.lineTo(-50, 100); g.lineTo(-20, 100); g.lineTo(40, 10); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-95, -5); g.lineTo(-125, -50); g.lineTo(-105, -50); g.lineTo(-75, -5); g.closePath(); g.fill(); g.fillStyle = A; g.beginPath(); g.arc(80, 0, 12, 0, TAU); g.fill(); }
  if (type === 'sante') { g.fillStyle = C; g.beginPath(); g.moveTo(0, 90); g.bezierCurveTo(-140, 0, -90, -110, 0, -40); g.bezierCurveTo(90, -110, 140, 0, 0, 90); g.fill();
    L([[-110, 0], [-40, 0], [-20, -40], [5, 45], [25, -10], [110, -10]], A, 14); }
  if (type === 'robot') { L([[-90, 90], [-30, -10], [60, -60]], C, 26); g.fillStyle = A; [[-90, 90], [-30, -10], [60, -60]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 22, 0, TAU); g.fill(); });
    L([[60, -60], [100, -40]], C, 14); L([[60, -60], [90, -95]], C, 14); g.fillStyle = C; g.fillRect(-130, 95, 90, 24); }
  if (type === 'cyber') { g.fillStyle = C; g.beginPath(); g.roundRect ? g.roundRect(-75, -20, 150, 120, 18) : g.rect(-75, -20, 150, 120); g.fill(); L([[-45, -20], [-45, -60]], C, 22); g.beginPath(); g.strokeStyle = C; g.lineWidth = 22; g.arc(0, -60, 45, Math.PI, 0); g.stroke(); L([[45, -60], [45, -20]], C, 22);
    g.fillStyle = P; g.beginPath(); g.arc(0, 30, 16, 0, TAU); g.fill(); g.fillRect(-6, 30, 12, 40); L([[-130, -40], [-110, 20], [-130, 80]], A, 12); L([[130, -40], [110, 20], [130, 80]], A, 12); }
  if (type === 'batiment') { g.fillStyle = C; g.fillRect(-110, -40, 90, 140); g.fillRect(-10, -90, 70, 190); g.fillStyle = P; for (let j = 0; j < 4; j++) { g.fillRect(-95, -20 + j * 30, 22, 16); g.fillRect(-60, -20 + j * 30, 22, 16); g.fillRect(5, -70 + j * 40, 40, 20); }
    g.fillStyle = A; g.beginPath(); g.ellipse(100, 30, 34, 62, .4, 0, TAU); g.fill(); L([[70, 100], [100, 30]], C, 8); }
  if (type === 'recherche') { g.strokeStyle = C; g.lineWidth = 12; [0, 1, 2].forEach(i => { g.beginPath(); g.ellipse(0, 0, 120, 44, i * Math.PI / 3, 0, TAU); g.stroke(); }); g.fillStyle = A; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill(); }
  g.restore();
}

export default {
  id: 'S8',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [14, 30], ombre: { aire: 4.2, cible: [0, .8, -.2] }, soleil: [3, 7.5, 6] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 12 });

    // ---- mur d'alvéoles « secteurs »
    S.mur = group(scene, 0, 0, MURZ);
    mesh(box(8.3, .14, .5), mat(PAL.meubleFonce), 0, 1.3, .05, S.mur); // tablette basse du mur
    [-4.15, 4.15].forEach(x => mesh(box(.12, 4.2, .12), mat(PAL.neutre), x, 2.1, -.1, S.mur));
    const R = .82;
    S.alv = SECTEURS.map(([nom, x, y, ic], i) => {
      const tex = canvasTex(512, 512, (g, w) => iconeSecteur(g, w, ic));
      const geo = new THREE.CircleGeometry(R, 6); geo.rotateZ(Math.PI / 6);
      const p = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / R * .5 + .5, p.getY(k) / R * .5 + .5);
      const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6, color: 0x55627a });
      const face = mesh(geo, m, x, y, .06, S.mur); face.castShadow = false;
      const cadre = mesh(cyl(R + .06, R + .06, .1, 6), mat(PAL.nuit2), x, y, 0, S.mur); cadre.rotation.x = Math.PI / 2; cadre.rotation.y = Math.PI / 6; cadre.castShadow = false;
      const bord = new THREE.Mesh(new THREE.RingGeometry(R + .005, R + .05, 6, 1), new THREE.MeshBasicMaterial({ color: PAL.accent, transparent: true, opacity: 0 })); bord.geometry.rotateZ(Math.PI / 6); bord.position.set(x, y, .065); S.mur.add(bord);
      const h = glow(PAL.vif, 2.2, S.mur); h.position.set(x, y, -.1);
      return { m, bord, h, x, y, t0: .7 + i * .55, nom };
    });

    // ---- quatre élèves (casting propre à la scène : carnations, coiffures, filles et garçons variés)
    const looks = [
      { peau: 'fonce', cheveux: 'noir', coiffure: 'court', haut: PAL.habits[2], bas: PAL.pantalons[3], chaussures: PAL.clair },
      { peau: 'clair', cheveux: 'auburn', coiffure: 'queue', fille: true, haut: PAL.habits[3], bas: PAL.pantalons[0], chaussures: PAL.vif },
      { peau: 'caramel', cheveux: 'brunFonce', coiffure: 'afro', lunettes: true, haut: PAL.habits[1], bas: PAL.pantalons[1], chaussures: PAL.neutre },
      { peau: 'ebene', cheveux: 'noir', coiffure: 'tresses', fille: true, haut: PAL.habits[5], bas: PAL.pantalons[4], chaussures: PAL.clair, manchesCourtes: true },
    ];
    S.P = looks.map(o => eleve({ parent: scene, ...o }));
    S.P.forEach(E => E.head.children.forEach((c, i) => { if (i > 0) noShadow(c); })); // budget : seules les têtes portent ombre, pas les mèches
    // tenues : [vague 1, vague 2] (null = rien)
    const [P0, P1, P2, P3] = S.P;
    const casque = casqueChantier(P0), gil = gilet(P0), aud = casqueAudio(P1), bl = blouse(P2), lun = lunettesProtection(P3);
    S.tenues = [[casque, 1, 1], [gil, 1, 1], [aud, 0, 1], [bl, 1, 1], [lun, 0, 1]];

    // ---- paillasses (une par élève, à sa gauche = à droite de l'écran) + accessoires
    S.pied = XS.map(x => { const g = group(scene, x + .42, 0, ZP - .38); mesh(cyl(.2, .23, .98, 6), mat(PAL.meuble), 0, .49, 0, g); mesh(cyl(.25, .25, .04, 6), mat(PAL.plateau), 0, 1.0, 0, g); return g; });
    const top = (i) => group(S.pied[i], 0, 1.02, 0);
    S.eol = eolienne({ parent: top(0), h: .62, pale: .26, ry: -.3 }); noShadow(S.eol.root);
    S.bat = batiment({ parent: top(0), w: .26, h: .5, d: .26, toit: 'vert', couleur: PAL.clair, seed: 3 }); noShadow(S.bat.root);
    S.avion = avion({ parent: scene, echelle: .9 });
    S.tab = tablette({ parent: scene });
    S.pc = portable({ parent: top(1), ry: -1.15, echelle: .9, ecran: cadenasEcran }); noShadow(S.pc.root);
    S.ecg = moniteurECG({ parent: top(2) }); S.ecg.root.rotation.y = -.6;
    S.micro = microscope({ parent: top(2) }); S.micro.root.rotation.y = -1.2;
    S.bras = brasRobot({ parent: top(3) });
    S.mach = machine({ parent: top(3) }); S.mach.root.rotation.y = -.7;
    S.cle = cle({ parent: scene });
    // [objet, vague] : apparition au changement de tenue de sa vague (et disparition à la suivante)
    const vis = (o, e = 1) => ({ montrer: (k) => { o.root.visible = k > .001; o.root.scale.set(Math.max(.001, k) * e, o === S.bat ? o.root.scale.y : Math.max(.001, k) * e, Math.max(.001, k) * e); } });
    S.objets = [[vis(S.eol), 1], [vis(S.bat), 2], [S.avion, 1], [S.tab, 2], [{ montrer: (k) => { S.pc.root.visible = k > .001; S.pc.root.scale.setScalar(Math.max(.001, k) * .9); } }, 2],
      [S.ecg, 1], [S.micro, 2], [S.bras, 1], [S.mach, 2], [S.cle, 2]];

    // ---- bulles, pastilles, éclats
    S.eclats = S.P.map(() => eclat(scene));
    S.bCoche = bulle(scene, 'coche'); S.bIdee = bulle(scene, 'ampoule'); S.bEng = bulle(scene, 'engrenage');
    S.ok = pastille(scene, 'Ça marche !');

    // ---- plans
    S.plans = {
      w0: { pos: [0, 2.6, 10.0], look: [0, 2.02, -1] }, w1: { pos: [.3, 2.6, 9.8], look: [.05, 2.02, -1] },
      v0: { pos: [0, 1.62, 6.0], look: [0, 1.15, 0] }, v1: { pos: [.15, 1.6, 5.8], look: [.05, 1.15, 0] },
      ca0: { pos: [-1.45, 1.72, 4.5], look: [-.95, 1.22, .5] }, ca1: { pos: [-1.1, 1.68, 4.3], look: [-.9, 1.22, .5] },
      cb0: { pos: [.6, 1.72, 4.5], look: [1.12, 1.22, .5] }, cb1: { pos: [1.1, 1.68, 4.3], look: [1.12, 1.22, .5] },
      h0: { pos: [0, 2.6, 10.0], look: [0, 2.02, -1] }, h1: { pos: [-.25, 2.66, 10.3], look: [0, 2.05, -1] },
    };

    // ---- calque de texte
    ctx.ov.standard('Des métiers qui <em>changent le monde</em>', ['De <b>bac +2</b> à <b>bac +8</b>'], { lignesMax: 1 }); ctx.ov._std.sous.el.style.fontSize = '48px';
    S.etqSect = S.alv.map(a => ctx.ov.etiquette(a.nom, 'sombre').css({ textAlign: 'center', lineHeight: '1.05', fontSize: '40px', padding: '6px 9px', letterSpacing: '-.02em' }));
    // cartes : centres calculés en projetant la place de chaque élève dans le plan « vague »
    const cam = ctx.camera; cam.position.set(...S.plans.v0.pos); cam.lookAt(...S.plans.v0.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    // cartes : 4 places fixes sous les élèves (la 1re plus large : « énergies renouvelables » tient sur une ligne)
    const Hc = 150, Y0 = 610; const PL1 = [[70, 520], [610, 400], [1030, 400], [1450, 400]], PL2 = [[130, 400], [610, 400], [1030, 400], [1450, 400]];
    const carte = (pl, [sect, metier]) => ctx.ov.carte({ x: pl[0], y: Y0, w: pl[1], h: Hc, recto: sect.replace(' et ', ' et<br>'), verso: metier });
    S.c1 = VAGUE1.map((v, i) => carte(PL1[i], v)); S.c2 = VAGUE2.map((v, i) => carte(PL2[i], v));
    [...S.c1, ...S.c2].forEach(c => c.el.querySelectorAll('.face').forEach(f => { f.style.fontSize = '40px'; f.style.letterSpacing = '-.02em'; f.style.padding = '14px 16px'; f.style.lineHeight = '1.06'; }));
    S.etqMetier = VAGUE2.map(([, m]) => ctx.ov.etiquette(m, 'accent').css({ fontSize: '40px', textAlign: 'center', lineHeight: '1.05', padding: '6px 18px' }));
    S.toi = ctx.ov.pastilles([{ html: 'Et toi,<br><b>demain</b> ?', style: 'accent' }], { left: '1555px', top: '300px', width: '300px' });
    S.toi.items[0].css({ fontSize: '52px', padding: '18px 24px', whiteSpace: 'nowrap', lineHeight: '1.1', borderRadius: '36px', textAlign: 'center' });
  },

  update(t, ctx) {
    const S = ctx.S, { P, plans } = S; const camera = ctx.camera;

    // mur : au premier plan en plan large ; recule et descend pendant les plans « vague » / rapprochés (entièrement dans l'image)
    const recul = sstep(4.5, 5.2, t) * (1 - sstep(25.0, 26.0, t)); S.mur.position.set(0, lerp(.5, -1.4, recul), lerp(MURZ, -5.5, recul));
    // ================= mur : allumage en cascade, puis vague lumineuse finale
    S.alv.forEach((a, i) => { const k = sstep(a.t0, a.t0 + .3, t); const vague = pulse(t, 25.8 + i * .22, 26.1 + i * .22, 26.5 + i * .22, 27.1 + i * .22);
      const flash = pulse(t, a.t0, a.t0 + .08, a.t0 + .15, a.t0 + .6);
      a.m.color.setHex(0x55627a).lerp(new THREE.Color(0xffffff), k); a.m.emissiveIntensity = k * .22 + flash * .5 + vague * .45;
      a.bord.material.opacity = k * (.55 + .45 * flash) * (.85 + .15 * Math.sin(t * 2 + i)) ; a.h.material.opacity = k * .35 + flash * .5 + vague * .4; });

    // ================= personnages
    const tour = (tc) => easeInOut(prog(t, tc, tc + .7));                  // tour sur soi (changement de tenue)
    const v1 = sstep(T1 + .33, T1 + .37, t), v2 = sstep(T2 + .33, T2 + .37, t);   // tenue mise à mi-tour
    S.tenues.forEach(([o, a, b]) => o.montrer(clamp((a ? v1 : 0) * (1 - v2) + (b ? v2 : 0))));
    S.objets.forEach(([o, w]) => { const tc = w === 1 ? T1 : T2; let k = backOut(prog(t, tc + .3, tc + .75)); if (w === 1) k *= 1 - sstep(T2 + .15, T2 + .4, t); o.montrer(clamp(k, 0, 1.2)); });
    const wall = (i) => toW(S.mur, S.alv[i].x, S.alv[i].y, .1);
    const joie = pulse(t, 23.3, 23.7, 36, 37);
    const fin1 = pulse(t, 25.6, 26.0, 36, 37);
    P.forEach((E, i) => {
      const spin = TAU * (tour(T1) + tour(T2)); const hop = Math.sin(prog(t, T1 + .1, T1 + .6) * Math.PI) + Math.sin(prog(t, T2 + .1, T2 + .6) * Math.PI);
      let ry = [.12, .05, -.05, -.12][i];
      if (i === 1) ry += .95 * (pulse(t, 11.0, 11.4, 13.8, 14.2) + pulse(t, 15.9, 16.3, 18.6, 19.0)); // se tourne vers son portable
      if (i === 2) ry += .55 * (pulse(t, 11.0, 11.4, 13.0, 13.4) + pulse(t, 19.6, 20.0, 21.6, 22.0)); // vers le microscope
      if (i === 3) ry += .6 * pulse(t, 11.0, 11.4, 12.9, 13.3);
      E.pose(t, { x: XS[i], z: ZP, ry: ry + spin }); E.sauter(clamp(hop) * .8, .06);
      if (i === 2) E.pencher(.3 * (pulse(t, 11.2, 11.7, 12.8, 13.2) + pulse(t, 19.8, 20.3, 21.4, 21.9)));
      // regards : vers les alvéoles en début de scène
      E.regarder(wall([0, 1, 2, 3, 5, 4, 6][Math.min(6, Math.floor(clamp((t - .7) / .55, 0, 6.9)))]), (1 - sstep(4.6, 5.0, t)) * .9);
    });
    const [P0, P1, P2, P3] = P;
    // montrer des alvéoles du doigt (début)
    P1.pointer('d', wall(1), pulse(t, 1.4, 1.8, 2.5, 2.9)); P3.pointer('g', wall(3), pulse(t, 2.5, 2.9, 3.6, 4.0)); P0.pointer('d', wall(4), pulse(t, 3.0, 3.4, 4.1, 4.5));
    P2.hocher(t, pulse(t, 3.6, 3.8, 4.4, 4.6));
    // --- P0 : énergies renouvelables (éolienne) → chef·fe de projet (tablette + bâtiment qui pousse)
    const eolW = toW(S.eol.root, 0, .62, 0), batW = toW(S.bat.root, 0, .35, 0);
    S.eol.tourner(-5 * Math.max(0, t - 5.6));
    const pousse = easeOut(prog(t, 11.3, 12.6)); S.bat.root.scale.y = Math.max(.001, pousse); S.bat.allumer(sstep(12.5, 13.0, t) * (.7 + .3 * Math.sin(t * 2)));
    P0.pointer('g', eolW, pulse(t, 6.0, 6.4, 7.6, 8.0)).poing('d', pulse(t, 8.2, 8.6, 9.6, 10.0));
    P0.main('d', P0.local(-.12, .3, .32), sstep(T2 + .4, T2 + .8, t) * (1 - fin1 * .0)); // tient la tablette
    P0.pointer('g', batW, pulse(t, 11.4, 11.8, 12.8, 13.2) + pulse(t, 16.4, 16.8, 17.8, 18.2)).poing('g', joie * .9);
    P0.regarder(eolW, pulse(t, 5.8, 6.2, 7.6, 8.0)).regarder(batW, pulse(t, 11.2, 11.6, 13.2, 13.6) + pulse(t, 16.2, 16.6, 18.2, 18.6));
    P0.sourire(.4 + .6 * clamp(joie + pulse(t, 8.2, 8.6, 9.6, 10) + pulse(t, 12.6, 13, 14.5, 15))).fin();
    // --- P1 : aéronautique (fait voler la maquette) → cybersécurité (tape, le cadenas se ferme)
    const w = 2.1; const vol = pulse(t, 5.9, 6.4, 9.6, 10.0);
    const volP = (tt) => v3(XS[1] - .18 + Math.sin(w * tt) * .3, 1.9 + Math.cos(2 * w * tt) * .08, ZP + .3 + Math.cos(w * tt) * .16);
    P1.main('d', volP(t), vol); const tape = pulse(t, 11.2, 11.5, 13.3, 13.6) + pulse(t, 16.1, 16.4, 18.3, 18.6);
    P1.taper(S.pc, t, clamp(tape)); P1.saluer('d', t, joie).poing('g', pulse(t, 13.6, 13.9, 14.7, 15.1));
    P1.regarder(volP(t), vol).sourire(.4 + .6 * clamp(joie + vol + pulse(t, 13.4, 13.8, 14.8, 15.2))).fin();
    // la maquette suit la main ; le nez suit la trajectoire
    const mainA = P1.mainW('d'); S.avion.root.position.copy(mainA).add(v3(0, .09, 0));
    if (vol > .01) { S.avion.root.lookAt(S.avion.root.position.clone().add(volP(t + .05).sub(volP(t)))); S.avion.root.rotateZ(Math.sin(w * t) * .5); }
    else S.avion.root.rotation.set(0, -.6, 0);
    const lock = sstep(12.9, 13.4, t) * (1 - sstep(15.9, 16.1, t)) + sstep(17.6, 18.1, t);
    if (t > T2) S.pc.draw(t, { k: lock }, cadenasEcran);
    // --- P2 : biomédical (ECG) → chercheur·se (microscope)
    S.ecg.draw(t); const ecgW = toW(S.ecg.root, 0, .18, 0), micW = toW(S.micro.root, 0, .36, -.05);
    P2.pointer('g', ecgW, pulse(t, 6.3, 6.7, 7.5, 7.9)).poing('d', pulse(t, 8.6, 9.0, 9.8, 10.1)).applaudir(t, joie * .9);
    P2.main('g', toW(S.micro.root, .06, .14, .05), pulse(t, 11.5, 11.9, 12.7, 13.1) + pulse(t, 20.0, 20.4, 21.3, 21.7));
    P2.regarder(ecgW, pulse(t, 5.9, 6.3, 8.4, 8.8)).regarder(micW, pulse(t, 11.3, 11.7, 12.9, 13.3) + pulse(t, 19.8, 20.2, 21.5, 21.9));
    if (t > 7.0 && t < 8.3) P2.hocher(t, pulse(t, 7.0, 7.2, 8.0, 8.3));
    P2.sourire(.4 + .6 * clamp(joie + pulse(t, 8.6, 9, 9.8, 10.1) + pulse(t, 13.1, 13.5, 14.8, 15.2))).fin();
    // --- P3 : roboticien·ne (pilote le bras) → technicien·ne supérieur·e (clé, la machine démarre)
    const bp = t - 5.6; S.bras.poser(Math.sin(bp * 1.3) * .9, .35 + .35 * Math.sin(bp * 1.7), .8 + .45 * Math.sin(bp * 1.1 + 1), .5 + .5 * Math.sin(bp * 2.2));
    const machW = toW(S.mach.root, .0, .17, .16);
    const marche = sstep(12.7, 13.1, t); S.mach.tourner(-3 * Math.max(0, t - 12.7) * marche); S.mach.voyant(marche * (.6 + .4 * Math.sin(t * 8)));
    P3.pointer('g', toW(S.bras.poignet, 0, 0, 0), pulse(t, 6.0, 6.4, 8.8, 9.2)).poing('d', pulse(t, 9.2, 9.5, 9.9, 10.1));
    P3.main('g', machW.clone().add(v3(Math.sin(t * 7) * .02, Math.cos(t * 7) * .02, .02)), pulse(t, 11.3, 11.7, 12.5, 12.9) + pulse(t, 19.5, 19.9, 21.0, 21.4));
    P3.poing('d', pulse(t, 13.2, 13.5, 14.6, 15.0)).saluer('g', t, joie);
    P3.regarder(toW(S.bras.poignet, 0, 0, 0), pulse(t, 5.8, 6.2, 9.0, 9.4)).regarder(machW, pulse(t, 11.1, 11.5, 13.0, 13.4) + pulse(t, 19.3, 19.7, 21.2, 21.6));
    P3.sourire(.4 + .6 * clamp(joie + pulse(t, 13.1, 13.5, 14.6, 15))).fin();
    // objets tenus (après fin() : positions des mains de l'image courante)
    S.tab.root.position.copy(P0.mainW('d')).add(v3(0, .08, .03)); S.tab.root.rotation.set(-.9, P0.root.rotation.y, 0);
    S.cle.root.position.copy(P3.mainW('g')); S.cle.root.rotation.set(0, 0, Math.sin(t * 7) * .4 + .6);

    // ================= caméra
    camShots(camera, t, [[0, plans.w0], [4.5, plans.w1], [5.2, plans.v0], [15.0, plans.v1], [15.8, plans.ca0], [18.8, plans.ca1], [19.4, plans.cb0], [22.0, plans.cb1],
      [22.8, plans.v0], [25.0, plans.v1], [26.0, plans.h0], [36, plans.h1]]);
    camDrift(camera, t, .015);

    // ================= bulles, éclats (après la caméra)
    P.forEach((E, i) => { S.eclats[i].jouer(t, T1 + .25 + i * .03, E.tete(), .9, .5); });
    // 2e éclat : on rejoue le même sprite au 2e changement (il est libre à ce moment-là)
    if (t > T2) P.forEach((E, i) => S.eclats[i].jouer(t, T2 + .25 + i * .03, E.tete(), .9, .5));
    if (t < 16.5) S.bCoche.montrer(t, 13.5, 15.4, P1.tete(), camera, { dx: -.3 }); else S.bCoche.montrer(t, 18.1, 19.4, P1.tete(), camera, { dx: -.3 });
    S.bIdee.montrer(t, 13.1, 15.4, P2.tete(), camera, { dx: .3 });
    S.ok.montrer(t, 13.0, 15.3, machW, camera, { dx: -.1, dy: .55 });
    S.bEng.montrer(t, 20.2, 21.9, P3.tete(), camera, { dx: .42, dy: .12 });

    // ================= texte
    const large = (1 - sstep(4.9, 5.2, t)) + sstep(25.6, 26.0, t);
    S.etqSect.forEach((e, i) => { const a = S.alv[i]; e.suivre(toW(S.mur, a.x, a.y - .74, .1), camera, clamp(large * pop(t, a.t0 + .1, .4)), { dy: 0 }); });
    const c1k = sstep(T1 + .3, T1 + .5, t) * (1 - sstep(T2 - .1, T2 + .15, t));
    const c2k = sstep(T2 + .35, T2 + .55, t) * (1 - sstep(15.2, 15.5, t)) + sstep(22.8, 23.1, t) * (1 - sstep(25.3, 25.6, t));
    S.c1.forEach((c, i) => { const u = pop(t, T1 + .3 + i * .08, .4); c.voir(c1k, { ech: .8 + .2 * clamp(u) }); c.retourner(easeInOut(prog(t, 5.75 + i * .2, 6.2 + i * .2))); });
    S.c2.forEach((c, i) => { const u = pop(t, T2 + .35 + i * .08, .4); c.voir(c2k, { ech: .8 + .2 * clamp(u) }); c.retourner(easeInOut(prog(t, 10.85 + i * .2, 11.3 + i * .2))); });
    const proche = sstep(15.6, 16.0, t) * (1 - sstep(22.3, 22.7, t));
    S.etqMetier.forEach((e, i) => { const vis = i < 2 ? pulse(t, 15.9, 16.3, 18.9, 19.3) : pulse(t, 19.5, 19.9, 22.2, 22.6);
      e.suivre(P[i].tete().add(v3(0, .3, 0)), camera, proche * vis, { dy: -6 }); });
    S.toi.cascade(t, 27.0, .2); S.toi.voir(sstep(27.0, 27.2, t));
    ctx.ov.intro(t);
  },
};
