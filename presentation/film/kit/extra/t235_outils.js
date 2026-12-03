// kit/extra/t235_outils.js — props supplémentaires des scènes STI2D T2 · T3 · T5 (agent t235).
// Même convention que kit/props.js : fabrique({ parent, x, y, z, ry, echelle, … }) → { root, …, fonctions pilotées par t }.
// Avant d'un objet = +z local. Aucune animation autonome : la scène appelle les fonctions dans update(t).
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import { TAU, clamp, lerp, mat, matBasic, matGlow, mesh, box, cyl, cone, sph, group, canvasTex, glow, tube, rrect, prng } from '../core.js';

const FONT = 'Inter, system-ui, sans-serif';
const place = (g, o) => { if (o.parent) o.parent.add(g); g.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); g.rotation.y = o.ry ?? 0; if (o.echelle) g.scale.setScalar(o.echelle); return g; };
const acier = () => mat(PAL.metal, { metalness: .4, roughness: .5 });
/** Bleu « information » (charte STI2D : ciel). */
export const BLEU_INFO = new THREE.Color(PAL.ciel[0]).getHex();

/** Écran plat (plan non éclairé) avec texture canvas redessinable. Retour : { mesh, tex, draw(fn, t, opts) } */
function ecranPlat(w, h, cw, ch, parent) {
  const tex = canvasTex(cw, ch); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  parent.add(m); return { mesh: m, tex, draw: (fn, t, o) => { fn(tex.userData.ctx, cw, ch, t, o || {}); tex.needsUpdate = true; } };
}

// =========================================================================== CASQUE DE CHANTIER
/** Pose un casque de chantier sur la tête d'un élève (characters.eleve). */
export function casqueChantier(E, couleur = PAL.accent) {
  const m = mat(couleur, { roughness: .45 });
  const c = mesh(new THREE.SphereGeometry(.19, 10, 6, 0, TAU, 0, Math.PI / 2), m, 0, .055, -.01, E.head); c.scale.set(1, .85, 1.08);
  const v = mesh(cyl(.215, .215, .018, 12), m, 0, .055, .02, E.head); v.scale.z = 1.12; v.castShadow = false;
  mesh(box(.03, .05, .3), m, 0, .2, -.01, E.head).castShadow = false;
  return c;
}

// =========================================================================== TABLETTE
/** Tablette tenue en main. o: { ecran(g,w,h,t,o) } — écran vers +z, ≈ 26 × 18 cm. Retour : { root, draw(t, opts, fn) } */
export function tablette(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.26, .18, .012), mat(0x2b3a3a, { roughness: .4 }), 0, 0, 0, root).castShadow = false;
  const e = ecranPlat(.24, .16, 384, 256, root); e.mesh.position.z = .0065;
  const fn0 = o.ecran || ecranPlan; const draw = (t, opts, fn) => e.draw(fn || fn0, t, opts); draw(0);
  return { root, draw, tex: e.tex };
}
/** Écran « maquette numérique » : bâtiment filaire en perspective qui tourne ; o.k : part construite (surlignée). */
export function ecranPlan(g, w, h, t, o = {}) {
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h);
  g.strokeStyle = rgba(PAL.ecranTrait, .13); g.lineWidth = 1;
  for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, h); g.stroke(); }
  for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); }
  const a = t * .5 + .4, ca = Math.cos(a), sa = Math.sin(a);
  const P = (x, y, z) => { const X = x * ca + z * sa, Z = -x * sa + z * ca; const s = 180 / (Z + 4); return [w / 2 + X * s * 1.1, h * .78 - y * s * .95 + Z * 6]; };
  const L = (A, B, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); };
  const et = 5, k = o.k ?? 1;
  for (let j = 0; j <= et; j++) { const y = j * .3, c = j / et <= k ? hex(PAL.accent) : hex(PAL.ecranTrait);
    const pts = [[-.6, -.5], [.6, -.5], [.6, .5], [-.6, .5]].map(([x, z]) => P(x, y, z));
    for (let i = 0; i < 4; i++) L(pts[i], pts[(i + 1) % 4], c, j / et <= k ? 3 : 2); }
  [[-.6, -.5], [.6, -.5], [.6, .5], [-.6, .5]].forEach(([x, z]) => L(P(x, 0, z), P(x, et * .3, z), hex(PAL.ecranTrait), 2));
  const top = [[-.6, -.5], [.6, -.5], [.6, .5], [-.6, .5]].map(([x, z]) => P(x, et * .3, z)), apex = P(0, et * .3 + .5, 0);
  top.forEach(p => L(p, apex, hex(PAL.vif), 2));
  g.fillStyle = rgba(PAL.vif, .3); g.fillRect(0, 0, w, 26); g.fillStyle = hex(PAL.accent); g.fillRect(10, 8, 50, 10);
}

// =========================================================================== GRUE DE CHANTIER (maquette)
/** Grue à tour. o: { h=1.4, fleche=.9 } Retour : { root, tete (rotation y), chariot(pos 0..1), cable(longueur), charge (groupe accroché) } */
export function grue(o = {}) {
  const H = o.h ?? 1.4, F = o.fleche ?? .9; const root = place(new THREE.Group(), o); const jaune = mat(PAL.accent, { roughness: .5 });
  mesh(box(.16, .05, .16), mat(PAL.neutre), 0, .025, 0, root);
  const mat_ = mesh(box(.06, H, .06), jaune, 0, H / 2, 0, root);
  void mat_;
  const tete = group(root, 0, H, 0);
  mesh(box(.07, .06, F + .32), jaune, 0, .03, F / 2 - .16, tete);
  mesh(box(.14, .1, .14), mat(PAL.neutre), 0, .03, -.26, tete); // contrepoids
  mesh(cone(.04, .18, 4), jaune, 0, .15, 0, tete).rotation.y = Math.PI / 4;
  const chariot = group(tete, 0, 0, .6); mesh(box(.06, .03, .06), mat(PAL.neutre), 0, -.015, 0, chariot);
  const cableM = mat(COMMUN.sombre); const cable = mesh(box(.006, 1, .006), cableM, 0, -.5, 0, chariot); cable.castShadow = false;
  const charge = group(chariot, 0, -.4, 0); mesh(box(.05, .02, .05), mat(COMMUN.sombre), 0, 0, 0, charge);
  const out = { root, tete, charge };
  out.chariot = (u) => { chariot.position.z = lerp(.15, F, u); };
  out.cable = (L) => { cable.scale.y = Math.max(.01, L); cable.position.y = -L / 2; charge.position.y = -L; };
  out.cable(.4); return out;
}

// =========================================================================== FILAIRE (« maquette numérique »)
/** Bâtiment en fil de fer (lignes non éclairées) : arêtes + planchers. o: { w, h, d, etages, couleur }.
 *  Retour : { root, mat, voir(k) (opacité) } */
export function filaire(o = {}) {
  const w = o.w ?? .5, h = o.h ?? 1, d = o.d ?? .5, et = o.etages ?? 5; const root = place(new THREE.Group(), o);
  const pts = []; const P = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  const rect = (y) => { const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; for (let i = 0; i < 4; i++) { P(c[i][0], y, c[i][1]); P(c[(i + 1) % 4][0], y, c[(i + 1) % 4][1]); } };
  for (let j = 0; j <= et; j++) rect(j * h / et);
  [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(([x, z]) => { P(x, 0, z); P(x, h, z); });
  if (o.toit === 'pente') { [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(([x, z]) => { P(x, h, z); P(0, h + h * .45, 0); }); }
  const m = new THREE.LineBasicMaterial({ color: o.couleur ?? BLEU_INFO, transparent: true, opacity: 0, depthWrite: false });
  const ls = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m); root.add(ls);
  return { root, mat: m, voir: (k) => { m.opacity = clamp(k); ls.visible = k > .01; } };
}

// =========================================================================== BORNE DE GESTION DE L'ÉNERGIE
/** Armoire de stockage / gestion de l'énergie avec écran. Retour : { root, draw(t, {niveau, pv, eol, conso}) } */
export function borne(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.34, .62, .22), mat(PAL.clair, { roughness: .5 }), 0, .31, 0, root);
  mesh(box(.36, .03, .24), mat(PAL.meubleFonce), 0, .635, 0, root);
  const e = ecranPlat(.26, .2, 256, 200, root); e.mesh.position.set(0, .43, .111);
  const ledM = matGlow(COMMUN.vertLed, 0x2a3a2a); mesh(box(.03, .03, .01), ledM, .12, .18, .112, root).castShadow = false;
  [-.07, .07].forEach(x => mesh(cyl(.025, .025, .02, 8), mat(PAL.accent), x, .12, .112, root).rotation.x = Math.PI / 2);
  const draw = (t, op = {}) => { e.draw(ecranEnergie, t, op); ledM.userData.set(.5 + .5 * Math.sin(t * 5)); };
  draw(0); return { root, draw };
}
/** Écran de la borne : jauge de batterie + deux barres de production (soleil, vent). */
export function ecranEnergie(g, w, h, t, o = {}) {
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h);
  const n = clamp(o.niveau ?? .5);
  // batterie
  g.strokeStyle = hex(PAL.clair); g.lineWidth = 6; rrect(g, 20, 40, 120, 130, 12); g.stroke(); g.fillStyle = hex(PAL.clair); g.fillRect(60, 28, 40, 12);
  const hh = 116 * n; g.fillStyle = n > .25 ? hex(PAL.vif) : '#e8590c'; rrect(g, 27, 163 - hh, 106, hh, 6); g.fill();
  g.fillStyle = '#fff'; g.font = `800 34px ${FONT}`; g.textAlign = 'center'; g.fillText(Math.round(n * 100) + ' %', 80, 116 + 12); g.textAlign = 'left';
  // production : soleil (orange) et vent (bleu)
  const bar = (y, k, c) => { g.fillStyle = rgba(PAL.trait, .25); rrect(g, 170, y, 66, 18, 9); g.fill(); g.fillStyle = c; rrect(g, 170, y, Math.max(10, 66 * clamp(k)), 18, 9); g.fill(); };
  g.fillStyle = hex(PAL.accent); g.beginPath(); g.arc(160, 64, 0, 0, TAU); g.fill();
  bar(52, o.pv ?? .7, hex(PAL.accent)); bar(96, o.eol ?? .5, hex(BLEU_INFO)); bar(140, o.conso ?? .4, hex(PAL.clair));
  // flèches qui défilent (flux d'énergie)
  g.strokeStyle = hex(PAL.accentClair); g.lineWidth = 4; const p = (t * 1.5) % 1;
  for (let i = 0; i < 3; i++) { const x = 150 + ((p + i / 3) % 1) * 90; g.beginPath(); g.moveTo(x, 186); g.lineTo(x + 10, 192); g.lineTo(x, 198); g.stroke(); }
}

// =========================================================================== RÉSEAU : routeur, lampe connectée, capteur
/** Routeur / point d'accès : boîtier, 2 antennes, rangée de LED. Retour : { root, leds(t, k) } */
export function routeur(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.3, .06, .2), mat(0x2b3a3a, { roughness: .4 }), 0, .03, 0, root);
  [-1, 1].forEach(s => { const a = mesh(cyl(.008, .012, .22, 5), mat(0x2b3a3a), s * .11, .17, -.08, root); a.rotation.z = s * -.15; a.castShadow = false; });
  const L = [0, 1, 2, 3].map(i => { const m = matGlow(i === 0 ? COMMUN.vertLed : BLEU_INFO, 0x2a3a3a); mesh(box(.022, .012, .01), m, -.09 + i * .06, .04, .101, root).castShadow = false; return m; });
  return { root, leds: (t, k = 1) => L.forEach((m, i) => m.userData.set(k * (i === 0 ? 1 : (Math.sin(t * (9 + i * 4) + i) > 0 ? 1 : .2)))) };
}
/** Lampe connectée sur pied. o: { h=.7 } Retour : { root, tete (position monde : toW), allumer(k, couleur?) } */
export function lampe(o = {}) {
  const H = o.h ?? .7; const root = place(new THREE.Group(), o);
  mesh(cyl(.1, .12, .03, 10), mat(PAL.neutre), 0, .015, 0, root); mesh(cyl(.012, .012, H, 6), mat(PAL.neutre), 0, H / 2, 0, root).castShadow = false;
  const m = matGlow(0xfff0c0, 0x8a9a90); const t = mesh(sph(.075, 10, 8), m, 0, H + .05, 0, root); t.castShadow = false;
  mesh(cyl(.05, .09, .07, 10, true), mat(PAL.clair, { side: THREE.DoubleSide }), 0, H + .1, 0, root).castShadow = false;
  const h = glow(0xfff0c0, .6, root); h.position.y = H + .05;
  return { root, tete: t, allumer: (k, c) => { m.userData.set(k, c); h.material.opacity = clamp(k) * .85; if (c !== undefined) h.material.color.set(c); } };
}
/** Petit capteur connecté (boîtier + écran segment). Retour : { root, led(k) } */
export function capteur(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.12, .16, .06), mat(PAL.clair, { roughness: .5 }), 0, .08, 0, root);
  const m = matGlow(BLEU_INFO, 0x2a3a3a); mesh(box(.08, .05, .01), m, 0, .11, .031, root).castShadow = false;
  return { root, led: (k) => m.userData.set(k) };
}

// =========================================================================== MONITEUR + CLAVIER (compatible E.taper)
/** Écran de bureau sur pied + clavier + souris. o: { ecran(g,w,h,t,o) } — l'utilisateur est côté +z.
 *  Retour : { root, draw(t, opts, fn), touche(s, dy, dz) (LOCAL, comme portable), ecranCentre(), normale(), souris } */
export function moniteur(o = {}) {
  const root = place(new THREE.Group(), o); const noir = mat(0x23302b, { roughness: .45 });
  mesh(box(.2, .012, .14), noir, 0, .006, -.12, root); mesh(box(.04, .26, .03), noir, 0, .14, -.14, root);
  const tete = group(root, 0, .36, -.12); tete.rotation.x = -.08;
  mesh(box(.6, .37, .025), noir, 0, 0, 0, tete);
  const e = ecranPlat(.57, .34, 640, 384, tete); e.mesh.position.z = .0135;
  mesh(box(.42, .015, .13), mat(0xdfe6e2), 0, .008, .13, root); // clavier
  const souris = mesh(box(.05, .022, .08), mat(0xdfe6e2), .32, .011, .14, root);
  const fn0 = o.ecran; const draw = (t, opts, fn) => e.draw(fn || fn0, t, opts); if (fn0) draw(0);
  return { root, draw, souris, tete,
    touche: (s = 1, dy = 0, dz = 0) => new THREE.Vector3(s * .08, .045 + dy, .13 + dz),
    normale: () => new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),
    ecranCentre: () => tete.localToWorld(new THREE.Vector3(0, 0, 0)) };
}
/** Écran « simulation » : poutre/pièce colorée selon la contrainte (bleu → rouge) + courbe qui se trace. o.k : avancement 0..1 */
export function ecranSimu(g, w, h, t, o = {}) {
  const k = clamp(o.k ?? 1); g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h);
  g.fillStyle = rgba(PAL.vif, .25); g.fillRect(0, 0, w, 30);
  for (let i = 0; i < 6; i++) { g.fillStyle = i === 2 ? hex(PAL.accent) : rgba(PAL.trait, .55); g.fillRect(12 + i * 28, 8, 16, 14); }
  // pièce (support en équerre) maillée et colorée
  const ramp = (u) => { const c = [[40, 90, 220], [40, 200, 220], [60, 210, 90], [250, 210, 40], [235, 70, 40]]; u = clamp(u) * 4; const i = Math.min(3, Math.floor(u)), f = u - i;
    return `rgb(${c[i].map((v, j) => Math.round(v + (c[i + 1][j] - v) * f)).join(',')})`; };
  const x0 = 40, y0 = 70, cw = 22, ch = 22, nx = 13, ny = 10, def = .35 * k * (.9 + .1 * Math.sin(t * 3));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const inL = i < 4 || j > 6; if (!inL) continue;
    const s = clamp((i < 4 ? (1 - j / ny) * .5 + (4 - i) * .06 : (j - 6) * .05 + (i / nx) * .7) * k * 1.2);
    const dy = def * (i / nx) * (i / nx) * 30; g.fillStyle = k > 0 ? ramp(s) : rgba(PAL.trait, .5);
    g.fillRect(x0 + i * cw, y0 + j * ch + dy, cw - 2, ch - 2);
  }
  // flèche de charge
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 + nx * cw - 12, y0 + 90); g.lineTo(x0 + nx * cw - 12, y0 + 150 + def * 30); g.stroke();
  g.beginPath(); g.moveTo(x0 + nx * cw - 22, y0 + 138 + def * 30); g.lineTo(x0 + nx * cw - 12, y0 + 152 + def * 30); g.lineTo(x0 + nx * cw - 2, y0 + 138 + def * 30); g.stroke();
  // échelle de couleur
  for (let i = 0; i < 20; i++) { g.fillStyle = ramp(i / 19); g.fillRect(x0 + i * 13, h - 50, 13, 16); }
  // courbe (droite de l'écran)
  const gx = 380, gy = 70, gw = 230, gh = 240; g.strokeStyle = rgba(PAL.trait, .6); g.lineWidth = 2; g.strokeRect(gx, gy, gw, gh);
  g.strokeStyle = hex(PAL.accent); g.lineWidth = 5; g.beginPath();
  for (let i = 0; i <= 60 * k; i++) { const u = i / 60; const y = gy + gh - 20 - (1 - Math.exp(-u * 4)) * (gh - 50) - Math.sin(u * 18) * 10 * Math.exp(-u * 3); i ? g.lineTo(gx + 10 + u * (gw - 20), y) : g.moveTo(gx + 10, y); }
  g.stroke();
}
/** Écran d'oscilloscope : sinusoïde qui défile + carré. o.k : signal présent 0..1 */
export function ecranOscillo(g, w, h, t, o = {}) {
  const k = clamp(o.k ?? 1); g.fillStyle = '#071a10'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(129,199,132,.25)'; g.lineWidth = 1;
  for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * w / 10, 0); g.lineTo(i * w / 10, h); g.stroke(); }
  for (let j = 1; j < 8; j++) { g.beginPath(); g.moveTo(0, j * h / 8); g.lineTo(w, j * h / 8); g.stroke(); }
  g.strokeStyle = '#ffd54a'; g.lineWidth = 4; g.beginPath();
  for (let x = 0; x <= w; x += 4) { const y = h * .36 - Math.sin(x / w * TAU * 2 - t * 6) * h * .22 * k; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.strokeStyle = '#5fd3ff'; g.lineWidth = 3; g.beginPath();
  for (let x = 0; x <= w; x += 2) { const y = h * .78 - (Math.sin(x / w * TAU * 2 - t * 6) > 0 ? 1 : -1) * h * .1 * k; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
}
/** Écran du multimètre : valeur affichée (texte). o: { texte='5.00 V' } */
export function ecranMulti(g, w, h, t, o = {}) {
  g.fillStyle = '#c9dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2a1f'; g.font = `800 ${Math.round(h * .5)}px ${FONT}`; g.textAlign = 'right';
  g.fillText(o.texte ?? '0.00', w - 14, h * .76); g.textAlign = 'left';
}

// =========================================================================== MESURES : multimètre, oscilloscope
/** Multimètre de table (posé incliné) + 2 cordons. Retour : { root, draw(t, {texte}), pointe (Vector3 local, bout du cordon rouge, à piloter) } */
export function multimetre(o = {}) {
  const root = place(new THREE.Group(), o);
  const corps = group(root, 0, .09, 0); corps.rotation.x = -.5;
  mesh(box(.16, .26, .05), mat(PAL.accent, { roughness: .5 }), 0, 0, 0, corps);
  mesh(box(.13, .2, .012), mat(0x2b3a3a), 0, -.01, .026, corps).castShadow = false;
  const e = ecranPlat(.11, .055, 220, 110, corps); e.mesh.position.set(0, .06, .033);
  const sel = mesh(cyl(.035, .035, .015, 12), mat(0x1b2420), 0, -.035, .034, corps); sel.rotation.x = Math.PI / 2;
  mesh(box(.008, .03, .004), mat(PAL.clair), 0, -.02, .043, corps).castShadow = false;
  const draw = (t, op) => e.draw(ecranMulti, t, op); draw(0);
  return { root, corps, draw };
}
/** Oscilloscope de table. Retour : { root, draw(t, {k}) } — face vers +z. */
export function oscilloscope(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.46, .26, .28), mat(0xd7e2da, { roughness: .5 }), 0, .13, 0, root);
  mesh(box(.47, .03, .29), mat(PAL.meubleFonce), 0, .015, 0, root);
  const e = ecranPlat(.26, .18, 320, 220, root); e.mesh.position.set(-.07, .145, .141);
  for (let i = 0; i < 6; i++) mesh(cyl(.016, .016, .02, 8), mat(i % 3 === 0 ? PAL.accent : 0x2b3a3a), .12 + (i % 2) * .06, .2 - Math.floor(i / 2) * .055, .145, root).rotation.x = Math.PI / 2;
  const draw = (t, op) => e.draw(ecranOscillo, t, op); draw(0);
  return { root, draw };
}

// =========================================================================== MICROCONTRÔLEUR (carte générique, sans logo)
/** Carte à microcontrôleur + plaque d'essai + 5 LED + fils. Retour : { root, leds(etats[5] 0..1), carte, plaque, pointFil (Vector3 local) } */
export function carteMicro(o = {}) {
  const root = place(new THREE.Group(), o);
  const carte = group(root, -.13, 0, 0);
  mesh(box(.15, .012, .11), mat(COMMUN.pcb), 0, .006, 0, carte);
  mesh(box(.05, .01, .02), mat(0x1a1f26), .01, .017, 0, carte).castShadow = false;
  mesh(box(.12, .012, .01), mat(0x1a1f26), 0, .018, .045, carte).castShadow = false;
  mesh(box(.12, .012, .01), mat(0x1a1f26), 0, .018, -.045, carte).castShadow = false;
  mesh(box(.035, .025, .03), mat(0xc9d1db, { metalness: .6 }), -.07, .02, .02, carte).castShadow = false; // prise USB
  const ledC = matGlow(COMMUN.vertLed, 0x2a3a2a); mesh(box(.008, .006, .008), ledC, .05, .015, .02, carte).castShadow = false;
  const plaque = group(root, .1, 0, 0);
  mesh(box(.2, .02, .12), mat(0xf0f2ee, { roughness: .7 }), 0, .01, 0, plaque);
  mesh(box(.19, .002, .004), mat(COMMUN.rouge), 0, .021, .05, plaque).castShadow = false;
  mesh(box(.19, .002, .004), mat(0x2b5fd0), 0, .021, -.05, plaque).castShadow = false;
  const couleurs = [COMMUN.rouge, PAL.accent, 0xffd54a, COMMUN.vertLed, BLEU_INFO];
  const L = couleurs.map((c, i) => { const m = matGlow(c, 0x5a5f58); const x = -.07 + i * .035;
    mesh(cyl(.008, .008, .02, 8), m, x, .034, .0, plaque).castShadow = false; mesh(sph(.008, 8, 5), m, x, .044, 0, plaque).castShadow = false;
    const h = glow(c, .09, plaque); h.position.set(x, .045, 0); return { m, h }; });
  // fils (fixes) carte → plaque
  [[COMMUN.rouge, .03], [PAL.accent, .0], [BLEU_INFO, -.03]].forEach(([c, z], i) => tube([[-.07, .02, z], [-.02 + i * .01, .07, z], [.04 + i * .03, .025, z * .5]], .004, mat(c), root, 8).castShadow = false);
  return { root, carte, plaque, ledCarte: ledC, leds: (e) => L.forEach((l, i) => { const k = clamp(e[i] ?? 0); l.m.userData.set(k); l.h.material.opacity = k * .9; }) };
}

// =========================================================================== FEUILLE (éco-conception) — icône de bulle
/** Icône « feuille » (256×256) pour bulle(scene, iconeFeuille). */
export function iconeFeuille(g) {
  g.translate(128, 132); g.rotate(-.6); g.fillStyle = hex(PAL.vif); g.beginPath(); g.moveTo(0, -84); g.bezierCurveTo(70, -50, 70, 50, 0, 84); g.bezierCurveTo(-70, 50, -70, -50, 0, -84); g.fill();
  g.strokeStyle = hex(PAL.primaire); g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -70); g.lineTo(0, 100); g.stroke();
  [-40, -10, 20, 50].forEach(y => { g.beginPath(); g.moveTo(0, y); g.lineTo(-30, y - 24); g.moveTo(0, y); g.lineTo(30, y - 24); g.stroke(); });
}
/** Icône « recyclage » (3 flèches en boucle) pour bulle(). */
export function iconeRecycle(g) {
  g.translate(128, 128); g.strokeStyle = hex(PAL.vif); g.fillStyle = hex(PAL.vif); g.lineWidth = 20; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); g.beginPath(); g.arc(0, 0, 70, -1.25, -.15); g.stroke();
    g.beginPath(); g.moveTo(Math.cos(-.05) * 70 + 22, Math.sin(-.05) * 70 - 14); g.lineTo(Math.cos(.05) * 70, Math.sin(.05) * 70 + 22); g.lineTo(Math.cos(-.05) * 70 - 24, Math.sin(-.05) * 70 - 12); g.fill(); g.restore(); }
}

// =========================================================================== GRAND ÉCRAN SUR PIED (présentation)
/** Grand écran sur pied. o: { w=1.1, h=.64, hauteur=1.35 (centre), ecran(g,w,h,t,o) } — face vers +z.
 *  Retour : { root, draw(t, opts, fn), point(u, v, dz) → Vector3 monde (u,v dans [-1,1]) devant la dalle } */
export function grandEcran(o = {}) {
  const W = o.w ?? 1.1, H = o.h ?? .64, Y = o.hauteur ?? 1.35; const root = place(new THREE.Group(), o); const noir = mat(0x23302b, { roughness: .45 });
  mesh(box(.5, .04, .4), noir, 0, .02, 0, root); mesh(box(.07, Y, .05), noir, 0, Y / 2, -.04, root);
  mesh(box(W + .05, H + .05, .04), noir, 0, Y, 0, root);
  const e = ecranPlat(W, H, 640, 384, root); e.mesh.position.set(0, Y, .021);
  const fn0 = o.ecran; const draw = (t, opts, fn) => e.draw(fn || fn0, t, opts); if (fn0) draw(0);
  return { root, draw, point: (u, v, dz = .12) => root.localToWorld(new THREE.Vector3(u * W / 2, Y + v * H / 2, .021 + dz)) };
}
/** Sonde de mesure (pointe + manche), à placer dans la main. Retour : { root } — la pointe est en -y local. */
export function sonde(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(cyl(.012, .012, .12, 6), mat(o.couleur ?? COMMUN.rouge), 0, 0, 0, root).castShadow = false;
  mesh(cyl(.003, .003, .06, 4), mat(0xc9d1db, { metalness: .7 }), 0, -.09, 0, root).castShadow = false;
  return { root };
}
