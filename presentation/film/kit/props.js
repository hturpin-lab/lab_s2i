// kit/props.js — accessoires low-poly réutilisables, aux couleurs de la palette active.
// Convention : chaque fabrique prend un objet d'options { parent, x, y, z, ry, echelle, ... } et renvoie
// un objet { root, ...parties, ...fonctions pilotées par t }. « Avant » d'un objet = +z local. Unités ≈ mètres.
// Rien n'est animé tout seul : la scène appelle les fonctions (rouler, allumer, eclater…) dans update(t).
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from './palette.js';
import { TAU, clamp, lerp, mat, matBasic, matGlow, mesh, box, cyl, cone, ico, sph, group, canvasTex, prng, glow, tube, noShadow, rrect } from './core.js';

/** Applique les options de placement communes. */
function place(g, o) {
  if (o.parent) o.parent.add(g);
  g.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); g.rotation.y = o.ry ?? 0; if (o.echelle) g.scale.setScalar(o.echelle);
  return g;
}
const acier = () => mat(PAL.metal, { metalness: .4, roughness: .5 });

// =========================================================================== MOBILIER
/** Table de projet. o: { w=2.4, d=1.25, h=0.78 }. Retour : { root, w, d, h, dessus(x,z) → Vector3 monde } */
export function table(o = {}) {
  const w = o.w ?? 2.4, d = o.d ?? 1.25, h = o.h ?? .78; const root = place(new THREE.Group(), o);
  mesh(box(w, .05, d), mat(PAL.plateau, { roughness: .7 }), 0, h - .025, 0, root);
  mesh(box(w + .02, .03, d + .02), mat(PAL.meubleFonce), 0, h - .065, 0, root);
  const pm = mat(PAL.neutre, { metalness: .3 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => mesh(box(.06, h - .08, .06), pm, sx * (w / 2 - .12), (h - .08) / 2, sz * (d / 2 - .1), root));
  mesh(box(w - .3, .04, .04), pm, 0, .18, -(d / 2 - .1), root);
  return { root, w, d, h, dessus: (x = 0, z = 0, dy = 0) => root.localToWorld(new THREE.Vector3(x, h + dy, z)) };
}
/** Tabouret. o: { h=.6, couleur } */
export function tabouret(o = {}) {
  const h = o.h ?? .6; const root = place(new THREE.Group(), o);
  mesh(cyl(.19, .19, .05, 10), mat(o.couleur ?? PAL.primaire), 0, h, 0, root);
  [0, 1, 2].forEach(i => { const a = i / 3 * TAU; const l = mesh(cyl(.018, .022, h, 5), acier(), Math.cos(a) * .12, h / 2, Math.sin(a) * .12, root); l.rotation.set(Math.sin(a) * .18, 0, -Math.cos(a) * .18); });
  return { root, h };
}
/** Post-it posé à plat. o: { couleur, taille=.13 } */
export function postit(o = {}) {
  const s = o.taille ?? .13; const m = mesh(box(s, .006, s), mat(o.couleur ?? COMMUN.postit), 0, .003, 0); m.castShadow = false; place(m, o); m.position.y += .003; return { root: m };
}
/** Tasse. */
export function tasse(o = {}) { const m = mesh(cyl(.05, .045, .11, 9), mat(o.couleur ?? PAL.clair), 0, 0, 0); place(m, o); m.position.y += .055; return { root: m }; }
/** Carnet + crayon. */
export function carnet(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.36, .02, .26), mat(0xf5f8fc), 0, .01, 0, root); mesh(box(.36, .004, .02), mat(PAL.primaire), 0, .021, -.12, root);
  const p = mesh(cyl(.008, .008, .2, 6), mat(PAL.accent), .13, .03, .04, root); p.rotation.set(0, .9, Math.PI / 2);
  return { root };
}
/** Plante en pot (touche de vie). */
export function plante(o = {}) {
  const root = place(new THREE.Group(), o); const R = prng(7);
  mesh(cyl(.22, .17, .4, 7), mat(0xd9e3ee), 0, .2, 0, root); const lm = mat(PAL.vegetation);
  mesh(cyl(.02, .03, .5, 5), mat(0x8a6a48), 0, .6, 0, root);
  [[0, .95, 0, .3], [-.16, .72, .08, .2], [.17, .78, -.06, .22], [.03, 1.22, .03, .2]].forEach(([x, y, z, r]) => { const l = mesh(ico(r, 0), lm, x, y, z, root); l.rotation.set(R() * 3, R() * 3, 0); });
  return { root };
}
/** Arbre low-poly (ville, paysage). o: { h=1, type:'rond'|'palmier' } */
export function arbre(o = {}) {
  const h = o.h ?? 1; const root = place(new THREE.Group(), o);
  if (o.type === 'palmier') {
    const tr = mesh(cyl(.035 * h, .055 * h, h, 5), mat(0x8a6a48), 0, h / 2, 0, root); tr.rotation.z = .08;
    const lm = mat(PAL.vegetation);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const l = mesh(cone(.07 * h, .55 * h, 4), lm, .04 * h + Math.cos(a) * .2 * h, h * 1.0, Math.sin(a) * .2 * h, root);
      l.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); l.scale.z = .4; }
  } else {
    mesh(cyl(.04 * h, .06 * h, h * .5, 5), mat(0x8a6a48), 0, h * .25, 0, root);
    mesh(ico(.32 * h, 0), mat(PAL.vegetation), 0, h * .72, 0, root).rotation.set(.3, o.x ?? 0, .2);
    mesh(ico(.2 * h, 0), mat(new THREE.Color(PAL.vegetation).multiplyScalar(1.15).getHex()), .14 * h, h * .95, .05 * h, root);
  }
  return { root };
}

// =========================================================================== TABLEAU BLANC
/** Outils de dessin « à main levée » déterministes pour canvas 2D (croquis de tableau, plans).
 *  const d = mainLevee(g, 42); d.line([[x,y],...], ferme) ; d.rect(x,y,w,h) ; d.circ(x,y,r) ; d.arrow(x1,y1,x2,y2) */
export function mainLevee(g, seed = 42, amp = 2.2) {
  const R = prng(seed); const jit = () => (R() - .5) * amp;
  const line = (pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + jit(), y + jit()) : g.moveTo(x + jit(), y + jit())); if (close) g.closePath(); g.stroke(); };
  const rect = (x, y, w, h) => line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
  const circ = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; const rr = r + jit() * .4; i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + rr, y); } g.stroke(); };
  const arrow = (x1, y1, x2, y2) => { line([[x1, y1], [x2, y2]]); const a = Math.atan2(y2 - y1, x2 - x1);
    line([[x2 - Math.cos(a - .4) * 16, y2 - Math.sin(a - .4) * 16], [x2, y2], [x2 - Math.cos(a + .4) * 16, y2 - Math.sin(a + .4) * 16]]); };
  return { line, rect, circ, arrow, R, jit };
}
/** Fond de tableau blanc quadrillé + titre manuscrit. */
export function fondTableau(g, w, h, titre) {
  g.fillStyle = '#f2f6fb'; g.fillRect(0, 0, w, h);
  g.strokeStyle = rgba(PAL.vif, .08); g.lineWidth = 1;
  for (let x = 0; x < w; x += 28) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, h); g.stroke(); }
  for (let y = 0; y < h; y += 28) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); }
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (titre) { g.fillStyle = hex(PAL.primaire); g.font = '700 46px Inter, system-ui, sans-serif'; g.fillText(titre, 60, 82);
    g.strokeStyle = hex(PAL.primaire); g.lineWidth = 3; g.beginPath(); g.moveTo(60, 100); g.lineTo(60 + g.measureText(titre).width + 20, 100); g.stroke(); }
}
/** Tableau blanc mobile sur roulettes. o: { w=2.1, h=1.2, hauteur=1.62 (centre), dessin(g, w, h) sur canvas 1400×800 }
 *  Retour : { root, face, tex, w, h, cy, point(u, v) → Vector3 monde d'un point du tableau (u,v dans [-1,1]), DEVANT la surface } */
export function tableau(o = {}) {
  const BW = o.w ?? 2.1, BH = o.h ?? 1.2, BY = o.hauteur ?? 1.62; const root = place(new THREE.Group(), o);
  const tex = canvasTex(1400, 800, (g, w, h) => { if (o.dessin) o.dessin(g, w, h); else fondTableau(g, w, h); });
  const cadre = mat(0xc9d5e3, { metalness: .3, roughness: .5 });
  mesh(box(BW + .1, BH + .1, .05), cadre, 0, BY, 0, root);
  const face = mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }), 0, BY, .028, root); face.castShadow = false;
  mesh(box(BW * .7, .03, .1), cadre, 0, BY - BH / 2 - .06, .05, root);
  const pm = acier();
  [-1, 1].forEach(s => {
    mesh(box(.05, BY + .2, .05), pm, s * (BW / 2 + .07), (BY + .2) / 2, 0, root);
    mesh(box(.06, .04, .6), pm, s * (BW / 2 + .07), .07, 0, root);
    [-.27, .27].forEach(z => mesh(cyl(.035, .035, .03, 8), mat(COMMUN.pneu), s * (BW / 2 + .07), .035, z, root).rotation.z = Math.PI / 2);
  });
  [[-.62, PAL.vif], [-.48, COMMUN.rouge], [-.34, COMMUN.pneu]].forEach(([x, c]) => mesh(cyl(.018, .018, .14, 6), mat(c), x, BY - BH / 2 - .035, .06, root).rotation.z = Math.PI / 2);
  // point(u,v,dz) : dz = distance DEVANT la surface (≥ .1 pour une main : évite que la main traverse le tableau)
  const point = (u, v, dz = .12) => root.localToWorld(new THREE.Vector3(u * BW / 2, BY + v * BH / 2, .028 + dz));
  return { root, face, tex, w: BW, h: BH, cy: BY, point };
}

// =========================================================================== ÉCRANS (portable, smartphone)
/** Pièce CAO filaire (équerre support) : arêtes [p0, p1, surligné]. */
function areteCAO() {
  const E = [];
  const bx = (x0, y0, z0, x1, y1, z1) => { const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => E.push([v[a], v[b], 0])); };
  const ring = (cx, cy, cz, r, axis, hl) => { const n = 20; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
    const p = a => axis === 'z' ? [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz] : [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]; E.push([p(a0), p(a1), hl]); } };
  bx(-1, -.6, -.7, 1, -.4, .7); bx(-1, -.4, -.7, 1, .7, -.5);
  ring(0, .15, -.5, .28, 'z', 1); ring(0, .15, -.7, .28, 'z', 1);
  [-.55, .55].forEach(x => { ring(x, -.4, .25, .14, 'y', 0); ring(x, -.6, .25, .14, 'y', 0); });
  bx(-.25, -.4, -.5, .25, .05, -.3); return E;
}
let _cao = null;
/** Dessin d'écran « logiciel de CAO » : pièce filaire qui tourne. À passer à portable({ecran}) ou appeler dans draw. */
export function ecranCAO(g, w, h, t, o = {}) {
  _cao = _cao || areteCAO(); const sx = w / 640, sy = h / 400;
  g.save(); g.scale(sx, sy);
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, 640, 400);
  g.fillStyle = rgba(PAL.vif, .25); g.fillRect(0, 0, 640, 34);
  for (let i = 0; i < 9; i++) { g.fillStyle = i === 3 ? hex(PAL.accent) : rgba(PAL.trait, .55); g.fillRect(12 + i * 30, 9, 18, 16); }
  g.fillStyle = rgba(PAL.vif, .14); g.fillRect(0, 34, 128, 366);
  g.fillStyle = rgba(PAL.trait, .6); for (let i = 0; i < 9; i++) g.fillRect(14 + (i % 3 ? 14 : 0), 52 + i * 26, 70 - (i % 3) * 12, 8);
  g.strokeStyle = rgba(PAL.ecranTrait, .14); g.lineWidth = 1;
  for (let x = 128; x < 640; x += 24) { g.beginPath(); g.moveTo(x + .5, 34); g.lineTo(x + .5, 400); g.stroke(); }
  for (let y = 34; y < 400; y += 24) { g.beginPath(); g.moveTo(128, y + .5); g.lineTo(640, y + .5); g.stroke(); }
  const a = TAU * t / 8 + .6, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(.45), st = Math.sin(.45);
  const P = ([x, y, z]) => { let X = x * ca + z * sa, Z = -x * sa + z * ca; let Y = y * ct - Z * st; Z = y * st + Z * ct; const s = 300 / (Z + 4.2); return [384 + X * s * 1.05, 220 - Y * s * 1.05]; };
  g.lineCap = 'round';
  _cao.forEach(([p0, p1, hl]) => { const A = P(p0), B = P(p1); g.strokeStyle = hl ? hex(PAL.accent) : hex(PAL.ecranTrait); g.lineWidth = hl ? 2.6 : 2.2; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); });
  g.lineWidth = 3; [['#ff6b6b', [30, 0]], ['#4ad991', [0, -30]], ['#5fb0ff', [-18, 16]]].forEach(([c, [dx, dy]]) => { g.strokeStyle = c; g.beginPath(); g.moveTo(160, 370); g.lineTo(160 + dx, 370 + dy); g.stroke(); });
  g.restore();
}
/** Dessin d'écran « éditeur de code » : lignes colorées qui s'écrivent.
 *  o: { avance: 0..1 (part du code écrite), erreur: 0..1 (ligne 5 soulignée en rouge), ok: 0..1 (bandeau vert « OK ») }
 *  Gros blocs lisibles de loin, pas de vrai texte (illisible à 5 m de toute façon). */
export function ecranCode(g, w, h, t, o = {}) {
  const sx = w / 640, sy = h / 400; g.save(); g.scale(sx, sy);
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, 640, 400);
  g.fillStyle = rgba(PAL.vif, .25); g.fillRect(0, 0, 640, 34);
  [['#ff6b6b', 20], ['#ffc21a', 44], ['#4ad991', 68]].forEach(([c, x]) => { g.fillStyle = c; g.beginPath(); g.arc(x, 17, 7, 0, TAU); g.fill(); });
  g.fillStyle = rgba(PAL.vif, .12); g.fillRect(0, 34, 54, 366);
  const R = prng(11); const av = o.avance ?? 1; const N = 11; const cols = [hex(PAL.ecranTrait), hex(PAL.accent), '#e6edf5', '#4ad991', '#ff8f6b'];
  for (let i = 0; i < N; i++) { const y = 58 + i * 29; const ind = [0, 1, 1, 2, 2, 1, 1, 2, 2, 1, 0][i] * 34; let x = 72 + ind;
    g.fillStyle = rgba(PAL.trait, .5); g.fillRect(18, y + 3, 18, 8);
    const vis = clamp(av * N - i); if (vis <= 0) continue;
    const nb = 2 + Math.floor(R() * 3); const total = [];
    for (let k = 0; k < nb; k++) total.push([40 + R() * 110, cols[Math.floor(R() * cols.length)]]);
    const sum = total.reduce((s, a) => s + a[0] + 12, 0); let reste = sum * vis;
    const err = i === 4 && (o.erreur ?? 0) > 0, okL = i === 4 && (o.ok ?? 0) > 0;
    total.forEach(([lw, c]) => { const ww = Math.min(lw, Math.max(0, reste)); reste -= lw + 12; if (ww <= 0) return;
      g.fillStyle = okL ? '#4ad991' : c; rrect(g, x, y, ww, 14, 5); g.fill(); x += lw + 12; });
    if (err && !okL) { g.fillStyle = `rgba(255,80,70,${.28 * o.erreur})`; g.fillRect(54, y - 7, 586, 28);
      g.strokeStyle = `rgba(255,90,80,${o.erreur})`; g.lineWidth = 3.5; g.beginPath(); for (let q = 0; q <= 22; q++) g.lineTo(72 + ind + q * 12, y + 21 + (q % 2 ? 4 : 0)); g.stroke(); }
    if (okL) { g.fillStyle = `rgba(74,217,145,${.22 * o.ok})`; g.fillRect(54, y - 7, 586, 28); }
  }
  // curseur clignotant (fonction de t)
  if (Math.sin(t * TAU * 1.2) > 0 && av < 1) { const i = Math.min(N - 1, Math.floor(av * N)); g.fillStyle = '#fff'; g.fillRect(72 + 200 * ((av * N) % 1) + 40, 56 + i * 29, 4, 18); }
  if ((o.ok ?? 0) > 0) { g.globalAlpha = o.ok; g.fillStyle = '#25b46a'; rrect(g, 420, 336, 200, 48, 24); g.fill(); g.fillStyle = '#fff'; g.font = '800 30px Inter, system-ui, sans-serif'; g.fillText('✓  OK', 470, 371); g.globalAlpha = 1; }
  g.restore();
}
/** Ordinateur portable. o: { ouverture=-.32 (rad), ecran(g,w,h,t,opts) = ecranCAO }
 *  Retour : { root, lid, tex, draw(t, opts?, fn?) redessine l'écran, touche(cote=-1|1) → point LOCAL au-dessus du clavier,
 *             normale() → Vector3 monde vers l'utilisateur, ecranCentre() → Vector3 monde } */
export function portable(o = {}) {
  const root = place(new THREE.Group(), o); const alu = mat(0xb8c6d6, { metalness: .35, roughness: .45 });
  mesh(box(.46, .022, .32), alu, 0, .011, 0, root); mesh(box(.4, .004, .16), mat(0x2b3a4f), 0, .024, .03, root).castShadow = false;
  const lid = group(root, 0, .022, -.16); lid.rotation.x = o.ouverture ?? -.32;
  mesh(box(.46, .3, .014), alu, 0, .15, 0, lid);
  const tex = canvasTex(640, 400);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.42, .262), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, .152, .0075); lid.add(scr);
  const fn0 = o.ecran || ecranCAO;
  const draw = (t, opts, fn) => { (fn || fn0)(tex.userData.ctx, 640, 400, t, opts || {}); tex.needsUpdate = true; };
  draw(0);
  return { root, lid, tex, draw,
    touche: (s = 1, dy = 0, dz = 0) => new THREE.Vector3(s * .07, .045 + dy, .04 + dz),
    normale: () => new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),
    ecranCentre: () => lid.localToWorld(new THREE.Vector3(0, .15, 0)) };
}
/** Dessin d'écran de smartphone « appli de pilotage » : boutons ronds, l'un actif. o: { actif: index 0..3, k: 0..1 } */
export function ecranAppli(g, w, h, t, o = {}) {
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h);
  g.fillStyle = rgba(PAL.vif, .35); g.fillRect(0, 0, w, h * .14);
  g.fillStyle = hex(PAL.clair); rrect(g, w * .1, h * .045, w * .5, h * .05, h * .025); g.fill();
  for (let i = 0; i < 4; i++) { const x = w * (.28 + (i % 2) * .44), y = h * (.36 + Math.floor(i / 2) * .3); const on = o.actif === i ? (o.k ?? 1) : 0;
    g.fillStyle = on > .5 ? hex(PAL.accent) : rgba(PAL.trait, .35); g.beginPath(); g.arc(x, y, w * .16, 0, TAU); g.fill();
    g.fillStyle = on > .5 ? hex(PAL.ecran) : hex(PAL.clair); g.beginPath(); g.arc(x, y, w * .06, 0, TAU); g.fill(); }
  g.fillStyle = rgba(PAL.trait, .5); rrect(g, w * .3, h * .93, w * .4, h * .02, h * .01); g.fill();
}
/** Smartphone. o: { ecran(g,w,h,t,opts)=ecranAppli, couleur } — debout le long de +y, écran vers +z, ≈ 7,5 × 15,5 cm.
 *  Retour : { root, tex, draw(t, opts?) , parties[] (pour éclaté manuel) } */
export function smartphone(o = {}) {
  const root = place(new THREE.Group(), o);
  const dos = mesh(box(.075, .155, .009), mat(o.couleur ?? PAL.neutre, { metalness: .3, roughness: .4 }), 0, 0, 0, root);
  const tex = canvasTex(240, 500);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.068, .146), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = .0052; root.add(scr);
  const cam = mesh(cyl(.007, .007, .004, 8), mat(COMMUN.pneu), .022, .058, -.006, root); cam.rotation.x = Math.PI / 2;
  const fn0 = o.ecran || ecranAppli; const draw = (t, opts) => { fn0(tex.userData.ctx, 240, 500, t, opts || {}); tex.needsUpdate = true; }; draw(0);
  return { root, tex, draw, dos, ecran: scr, parties: [dos, scr, cam] };
}

// =========================================================================== ROBOTS
/** Robot à roues paramétrable.
 *  o.type : 'suiveur' (suiveur de ligne : barre de capteurs au ras du sol) | 'livreur' (bac de transport) |
 *           'assistant' (colonne + tête à écran) | 'sumo' (bas, lame avant) | 'course' (profilé, aileron) |
 *           'demineur' (chenilles + bras à pince)
 *  o: { couleur=PAL.robot, echelle=1.25, yeux=true (capteur ultrasons) }
 *  Retour : { root, corps, roues[], R (rayon roue), rouler(distance) (fait tourner les roues), osciller(t, k) (léger roulis),
 *    led(k, couleur?) + halo, capteurs(k) (suiveur : lueur des 3 capteurs au sol), ondes(t, k) (ultrasons),
 *    bac (livreur), tete + visage(t, humeur) (assistant), lame (sumo), bras{epaule,coude}, pince(k) (démineur),
 *    haut : hauteur locale du sommet (pour ancrer une bulle) }
 *  Le robot est posé sur y=0 de son parent : placer root.position.y = hauteur de la table. */
export function robot(o = {}) {
  const type = o.type || 'suiveur'; const col = o.couleur ?? PAL.robot;
  const root = place(new THREE.Group(), { echelle: 1.25, ...o });
  const corps = group(root); const coul = mat(col, { roughness: .4 }); const sombre = mat(0x3b4a5e); const pneu = mat(COMMUN.pneu);
  const cfg = { suiveur: { WR: .062, w: .24, l: .3, voie: .145, nb: 2 }, livreur: { WR: .07, w: .3, l: .4, voie: .18, nb: 4 }, assistant: { WR: .06, w: .28, l: .3, voie: .165, nb: 2 },
    sumo: { WR: .055, w: .3, l: .3, voie: .175, nb: 4 }, course: { WR: .05, w: .2, l: .42, voie: .13, nb: 4 }, demineur: { WR: .055, w: .28, l: .4, voie: .17, nb: 0 } }[type];
  const { WR, w, l, voie } = cfg; const out = { root, corps, roues: [], R: WR, type };
  // --- châssis commun : deux platines, entretoises, batterie, carte
  mesh(box(w, .012, l), coul, 0, WR, 0, corps);
  if (type !== 'course' && type !== 'sumo') {
    mesh(box(w - .02, .01, l - .04), coul, 0, WR + .085, -.01, corps);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => mesh(cyl(.007, .007, .085, 5), mat(COMMUN.laiton, { metalness: .6 }), sx * (w / 2 - .03), WR + .042, sz * (l / 2 - .04), corps).castShadow = false);
  }
  mesh(box(w * .55, .045, .09), sombre, 0, WR + .03, -.06, corps); // batterie
  const hc = (type === 'course' || type === 'sumo') ? WR + .012 : WR + .095; // hauteur de la carte
  mesh(box(.15, .008, .11), mat(COMMUN.pcb), 0, hc, -.02, corps);
  mesh(box(.04, .012, .04), mat(0x1a1f26), -.02, hc + .01, -.02, corps).castShadow = false;
  mesh(box(.11, .012, .012), mat(PAL.accent, { metalness: .5 }), 0, hc + .009, -.07, corps).castShadow = false;
  // LED d'état + halo
  const ledM = matGlow(COMMUN.vertLed, 0x2a3a2a);
  const led = mesh(sph(.014, 8, 6), ledM, .045, hc + .017, -.045, corps); led.castShadow = false;
  const halo = glow(COMMUN.vertLed, .12, corps); halo.position.set(.045, hc + .025, -.045);
  out.led = (k, c) => { ledM.userData.set(k, c); halo.material.opacity = clamp(k); if (c !== undefined) halo.material.color.set(c); const s = .1 + .1 * clamp(k); halo.scale.set(s, s, 1); };
  out.halo = halo; out.haut = WR + .13;
  // --- roues
  const roue = (x, z, r = WR, ep = .032) => { const g = group(root, x, r, z);
    mesh(cyl(r, r, ep, 14), pneu, 0, 0, 0, g).rotation.z = Math.PI / 2; mesh(cyl(r * .55, r * .55, ep + .004, 6), mat(PAL.accent), 0, 0, 0, g).rotation.z = Math.PI / 2; out.roues.push(g); return g; };
  if (cfg.nb === 2) { roue(-voie, .02); roue(voie, .02); mesh(sph(.02, 8, 6), mat(0xc9d1db, { metalness: .6 }), 0, .02, -l / 2 + .03, root); }
  if (cfg.nb === 4) [-1, 1].forEach(s => { roue(s * voie, l / 2 - .07); roue(s * voie, -l / 2 + .07); });
  out.rouler = (d) => { const a = d / WR; out.roues.forEach(r => { r.rotation.x = a; }); };
  out.osciller = (t, k = 1) => { corps.rotation.x = Math.sin(TAU * t * 1.5) * .012 * k; corps.position.y = Math.abs(Math.sin(TAU * t * 3)) * .003 * k; };
  // --- capteur à ultrasons (« yeux »)
  const yeux = (y, z, parent = corps) => { const s = group(parent, 0, y, z); mesh(box(.15, .055, .008), mat(PAL.vif), 0, 0, 0, s);
    [-.038, .038].forEach(x => { mesh(cyl(.02, .02, .03, 12), mat(0xdfe6ee, { metalness: .6, roughness: .35 }), x, 0, .018, s).rotation.x = Math.PI / 2;
      mesh(cyl(.013, .013, .032, 10), mat(0x2a3340), x, 0, .019, s).rotation.x = Math.PI / 2; }); return s; };
  const ondes = [];
  const mkOndes = (y, z) => { for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.085, .1, 20, 1, -0.6, 1.2), matBasic(PAL.ecranTrait, { transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.set(0, -Math.PI / 2, 0); m.position.set(0, y, z); m.userData.z0 = z; root.add(m); ondes.push(m); } };
  out.ondes = (t, k = 1) => ondes.forEach((m, i) => { const p = ((t * 1.5) + i / 3) % 1; m.scale.setScalar(.7 + p * 1.7); m.position.z = m.userData.z0 + p * .08; m.material.opacity = (1 - p) * .6 * k; });

  if (type === 'suiveur') {
    if (o.yeux !== false) { yeux(WR + .07, l / 2); mkOndes(WR + .07, l / 2 + .01); }
    // barre de capteurs infrarouges au ras du sol, à l'avant
    const barre = group(corps, 0, .028, l / 2 + .035);
    mesh(box(.2, .012, .035), mat(COMMUN.pcb), 0, 0, 0, barre);
    [-.02, .02].forEach(x => mesh(box(.012, WR - .03, .012), sombre, x * 3, (WR - .03) / 2, -.02, barre).castShadow = false);
    const cm = [], ch = [];
    [-.07, 0, .07].forEach(x => { const m = matGlow(0xff3b30, 0x402020); mesh(box(.022, .014, .022), m, x, .012, .0, barre).castShadow = false; cm.push(m);
      const h = glow(0xff3b30, .07, barre); h.position.set(x, -.02, 0); ch.push(h); });
    /** k : intensité 0..1 ; actif : index du capteur qui « voit » la ligne (-1 = aucun, 3 = tous) */
    out.capteurs = (k = 1, actif = 3) => cm.forEach((m, i) => { const on = (actif === 3 || actif === i) ? k : k * .25; m.userData.set(on); ch[i].material.opacity = on * .9; });
    out.barre = barre;
    // câbles
    [[COMMUN.rouge, -.03], [PAL.accent, -.01], [COMMUN.sombre, .01]].forEach(([c, x]) => tube([[x, hc + .005, 0], [x, hc + .045, .07], [x, WR + .09, l / 2 - .01]], .004, mat(c), corps, 8).castShadow = false);
  }
  if (type === 'livreur') {
    yeux(WR + .045, l / 2 + .0); mkOndes(WR + .045, l / 2 + .01);
    const bac = group(corps, 0, WR + .09, 0); const bm = mat(PAL.accent, { roughness: .6 });
    mesh(box(w - .02, .012, l - .08), bm, 0, .006, 0, bac);
    [[0, l / 2 - .04, w - .02, .012], [0, -l / 2 + .04, w - .02, .012]].forEach(([x, z, ww, dd]) => mesh(box(ww, .1, dd), bm, x, .056, z, bac));
    [-1, 1].forEach(s => mesh(box(.012, .1, l - .08), bm, s * (w / 2 - .016), .056, 0, bac));
    out.bac = bac; out.haut = WR + .22;
    /** Colis posé dans le bac (visible ou non) */
    out.colis = mesh(box(.14, .1, .16), mat(COMMUN.carton), 0, .062, 0, bac); mesh(box(.142, .012, .03), mat(0xe9dcb4), 0, .113, 0, bac).castShadow = false;
  }
  if (type === 'assistant') {
    mesh(cyl(.035, .05, .26, 8), mat(PAL.clair, { roughness: .5 }), 0, WR + .22, -.02, corps);
    const tete = group(corps, 0, WR + .42, -.02);
    const { RoundBox } = { RoundBox: box(.26, .19, .12) };
    mesh(RoundBox, mat(PAL.clair, { roughness: .5 }), 0, 0, 0, tete);
    const vt = canvasTex(256, 160);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.22, .14), new THREE.MeshBasicMaterial({ map: vt, toneMapped: false })); face.position.z = .0615; tete.add(face);
    [-1, 1].forEach(s => mesh(cyl(.012, .012, .06, 6), mat(PAL.accent), s * .09, .125, 0, tete));
    [-1, 1].forEach(s => mesh(sph(.02, 6, 5), mat(PAL.accent), s * .09, .16, 0, tete));
    /** visage(t, humeur 0..1) : yeux qui clignent, sourire qui s'agrandit avec l'humeur */
    out.visage = (t, joie = .5) => { const g = vt.userData.ctx; g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, 256, 160);
      const cl = (t % 3.1) < .12 ? .15 : 1; g.fillStyle = hex(PAL.ecranTrait);
      [-1, 1].forEach(s => { g.beginPath(); g.ellipse(128 + s * 52, 62, 20, 24 * cl, 0, 0, TAU); g.fill(); });
      g.strokeStyle = hex(PAL.accent); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(128, 96 - joie * 6, 34, .35 - joie * .2, Math.PI - .35 + joie * .2); g.stroke(); vt.needsUpdate = true; };
    out.visage(0); out.tete = tete; out.haut = WR + .56;
    yeux(WR + .04, l / 2); mkOndes(WR + .04, l / 2 + .01);
  }
  if (type === 'sumo') {
    mesh(box(w, .07, l - .04), mat(0x26303c, { roughness: .5 }), 0, WR + .045, -.01, corps);
    mesh(box(w - .06, .012, l - .12), coul, 0, WR + .086, -.01, corps);
    const lame = mesh(box(w + .04, .012, .13), mat(0xc9d1db, { metalness: .7, roughness: .3 }), 0, .04, l / 2 + .03, corps); lame.rotation.x = .55;
    led.position.set(.07, WR + .1, -.08); halo.position.set(.07, WR + .108, -.08);
    [-.06, .06].forEach(x => mesh(box(.03, .02, .012), matBasic(PAL.accent), x, WR + .06, l / 2 - .012, corps));
    out.lame = lame; out.haut = WR + .12;
  }
  if (type === 'course') {
    const coque = mesh(box(w - .04, .05, l * .62), coul, 0, WR + .045, -.03, corps);
    const nez = mesh(box(w - .08, .035, l * .32), coul, 0, WR + .03, l * .34, corps); nez.rotation.x = .12;
    mesh(box(w * .5, .03, .09), mat(0x16202c, { roughness: .2, metalness: .5 }), 0, WR + .078, .0, corps); // verrière
    [-1, 1].forEach(s => mesh(box(.012, .06, .012), sombre, s * (w / 2 - .04), WR + .09, -l / 2 + .04, corps));
    mesh(box(w + .06, .01, .07), mat(PAL.accent), 0, WR + .122, -l / 2 + .04, corps); // aileron
    mesh(box(w + .04, .008, .05), mat(PAL.accent), 0, WR - .005, l / 2 + .02, corps);
    led.position.set(0, WR + .078, -.11); halo.position.set(0, WR + .086, -.11);
    out.coque = coque; out.haut = WR + .15;
  }
  if (type === 'demineur') {
    // chenilles : bande + 3 galets par côté (out.roues = galets)
    [-1, 1].forEach(s => { const x = s * voie; mesh(box(.06, WR * 2, l - WR * 1.2), pneu, x, WR, 0, root);
      [-1, 0, 1].forEach(k => { const g = group(root, x + s * .032, WR, k * (l / 2 - WR)); mesh(cyl(WR * (k ? 1 : .8), WR * (k ? 1 : .8), .012, 10), mat(PAL.accent), 0, 0, 0, g).rotation.z = Math.PI / 2; out.roues.push(g); });
      [-1, 1].forEach(k => mesh(cyl(WR, WR, .06, 10), pneu, x, WR, k * (l / 2 - WR), root).rotation.z = Math.PI / 2); });
    yeux(WR + .04, l / 2 + .0);
    // bras articulé à 2 segments + pince
    const base = mesh(cyl(.05, .06, .04, 8), sombre, 0, WR + .11, .06, corps);
    const epaule = group(corps, 0, WR + .13, .06); const seg = mat(PAL.accent, { roughness: .5 });
    mesh(box(.035, .2, .035), seg, 0, .1, 0, epaule);
    const coude = group(epaule, 0, .2, 0); mesh(cyl(.028, .028, .05, 8), sombre, 0, 0, 0, coude).rotation.z = Math.PI / 2;
    mesh(box(.03, .18, .03), seg, 0, .09, 0, coude);
    const main = group(coude, 0, .18, 0); mesh(box(.07, .02, .03), sombre, 0, 0, 0, main);
    const doigts = [-1, 1].map(s => { const d = group(main, s * .028, .01, 0); mesh(box(.012, .07, .024), mat(0xc9d1db, { metalness: .6 }), 0, .035, 0, d); return d; });
    epaule.rotation.x = .5; coude.rotation.x = 1.1;
    out.bras = { epaule, coude, main }; out.pince = (k) => doigts.forEach((d, i) => { d.rotation.z = (i ? -1 : 1) * lerp(.05, .5, k); d.position.x = (i ? 1 : -1) * lerp(.012, .028, k); });
    out.pince(1); out.haut = WR + .45; void base;
  }
  return out;
}

// =========================================================================== DRONE (vue éclatée)
/** Drone quadrirotor éclatable. o: { couleur=PAL.vif, envergure=.5 }
 *  Retour : { root, parts:{coque, carte, batterie, capteur, bras[], moteurs[], helices[]}, eclater(k 0..1), helices(angle) } */
export function drone(o = {}) {
  const root = place(new THREE.Group(), o); const E = (o.envergure ?? .5) / 2; const col = o.couleur ?? PAL.vif;
  const P = []; const add = (obj, ex, ey, ez) => { obj.userData.p0 = obj.position.clone(); obj.userData.ex = new THREE.Vector3(ex, ey, ez); P.push(obj); return obj; };
  const parts = { bras: [], moteurs: [], helices: [] };
  const cg = cyl(.11, .13, .05, 8); const coque = add(mesh(cg, mat(col, { roughness: .4 }), 0, .03, 0, root), 0, .26, 0); coque.scale.z = 1.25;
  mesh(box(.08, .02, .1), mat(0x16202c, { roughness: .2 }), 0, .03, .05, coque).castShadow = false;
  parts.coque = coque;
  parts.carte = add(mesh(box(.14, .01, .16), mat(COMMUN.pcb), 0, -.002, 0, root), 0, .12, 0);
  mesh(box(.04, .012, .04), mat(0x1a1f26), 0, .01, 0, parts.carte).castShadow = false; mesh(box(.1, .012, .012), mat(PAL.accent, { metalness: .5 }), 0, .01, -.06, parts.carte).castShadow = false;
  parts.batterie = add(mesh(box(.09, .035, .15), mat(PAL.accent, { roughness: .5 }), 0, -.03, 0, root), 0, -.14, 0);
  parts.socle = add(mesh(box(.16, .012, .2), mat(0x3b4a5e), 0, -.012, 0, root), 0, -.02, 0);
  parts.capteur = add(mesh(sph(.03, 8, 6), mat(0x16202c, { roughness: .2, metalness: .4 }), 0, -.03, .13, root), 0, -.1, .22);
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const dx = sx * E * .72, dz = sz * E * .72;
    const b = add(mesh(box(.028, .018, Math.hypot(dx, dz)), mat(0x3b4a5e), dx / 2, 0, dz / 2, root), sx * .1, 0, sz * .1); b.rotation.y = Math.atan2(dx, dz); parts.bras.push(b);
    const m = add(mesh(cyl(.028, .032, .05, 8), mat(0xc9d1db, { metalness: .6, roughness: .35 }), dx, .025, dz, root), sx * .22, .08, sz * .22); parts.moteurs.push(m);
    const h = add(group(root, dx, .058, dz), sx * .3, .24, sz * .3);
    mesh(box(.22, .004, .024), mat(PAL.clair, { roughness: .5 }), 0, 0, 0, h).castShadow = false; mesh(cyl(.012, .012, .014, 6), mat(PAL.accent), 0, 0, 0, h); parts.helices.push(h); });
  const eclater = (k) => P.forEach(p => p.position.copy(p.userData.p0).addScaledVector(p.userData.ex, k));
  const helices = (a) => parts.helices.forEach((h, i) => { h.rotation.y = (i % 2 ? -1 : 1) * a + i; });
  return { root, parts, eclater, helices, pieces: P };
}

// =========================================================================== ÉNERGIE, MOBILITÉ
/** Panneau(x) photovoltaïque(s) sur châssis incliné. o: { cols=2, rangs=1, incl=.5 (rad), pied=true, pw=.5, ph=.8 }
 *  Retour : { root, plan (groupe incliné), reflet(k) éclaire les cellules } */
export function panneauPV(o = {}) {
  const root = place(new THREE.Group(), o); const cols = o.cols ?? 2, rangs = o.rangs ?? 1, pw = o.pw ?? .5, ph = o.ph ?? .8;
  const tex = canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#12306b'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,215,255,.75)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); } for (let j = 0; j <= 6; j++) { g.beginPath(); g.moveTo(0, j * h / 6); g.lineTo(w, j * h / 6); g.stroke(); } });
  const cm = new THREE.MeshStandardMaterial({ map: tex, roughness: .25, metalness: .35, emissive: 0x3b82f6, emissiveIntensity: 0 });
  const Wt = cols * pw, Ht = rangs * ph; const pied = o.pied !== false; const incl = o.incl ?? .5;
  const plan = group(root, 0, pied ? .12 + Math.sin(incl) * Ht / 2 : .03, 0); plan.rotation.x = -Math.PI / 2 + incl;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rangs; j++) { const x = (i - (cols - 1) / 2) * pw, y = (j - (rangs - 1) / 2) * ph;
    mesh(box(pw * .96, ph * .96, .025), mat(0xdfe6ee, { metalness: .5 }), x, y, 0, plan);
    const c = mesh(new THREE.PlaneGeometry(pw * .9, ph * .9), cm, x, y, .014, plan); c.castShadow = false; }
  if (pied) [-1, 1].forEach(s => { mesh(box(.03, .12 + Math.sin(incl) * Ht, .03), acier(), s * Wt * .35, (.12 + Math.sin(incl) * Ht) / 2, -Math.cos(incl) * Ht / 2 + .02, root);
    mesh(box(.03, .12, .03), acier(), s * Wt * .35, .06, Math.cos(incl) * Ht / 2 - .02, root); });
  return { root, plan, reflet: (k) => { cm.emissiveIntensity = k * .9; } };
}
/** Éolienne tripale. o: { h=2.4, pale=.9 } Retour : { root, rotor, tourner(angle) } (le rotor fait face à +z) */
export function eolienne(o = {}) {
  const h = o.h ?? 2.4, L = o.pale ?? .9; const root = place(new THREE.Group(), o); const blanc = mat(0xf2f6fa, { roughness: .6 });
  mesh(cyl(.035 * h / 2.4, .07 * h / 2.4, h, 8), blanc, 0, h / 2, 0, root);
  mesh(box(.12, .1, .26), blanc, 0, h + .03, .02, root);
  const rotor = group(root, 0, h + .03, .17); mesh(cone(.055, .12, 8), mat(PAL.accent), 0, 0, .03, rotor).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) { const p = group(rotor); p.rotation.z = i * TAU / 3; const b = mesh(box(.085, L, .018), blanc, .012, L / 2 + .03, 0, p); b.rotation.y = .25;
    b.geometry = b.geometry.clone(); const pos = b.geometry.attributes.position; for (let k = 0; k < pos.count; k++) if (pos.getY(k) > 0) pos.setX(k, pos.getX(k) * .35); pos.needsUpdate = true; b.geometry.computeVertexNormals(); }
  return { root, rotor, tourner: (a) => { rotor.rotation.z = a; } };
}
/** Vélo électrique simple (de profil, avance vers +x). Retour : { root, roues[], batterie, moteur, cadre, rouler(distance) } */
export function velo(o = {}) {
  const root = place(new THREE.Group(), o); const R = .33; const cadreM = mat(o.couleur ?? PAL.vif, { roughness: .4, metalness: .2 });
  const roues = [-.52, .52].map(x => { const g = group(root, x, R, 0);
    mesh(new THREE.TorusGeometry(R - .025, .025, 6, 20), mat(COMMUN.pneu), 0, 0, 0, g);
    for (let i = 0; i < 6; i++) { const s = mesh(box(.008, (R - .03) * 2, .008), mat(0xc9d1db, { metalness: .6 }), 0, 0, 0, g); s.rotation.z = i * Math.PI / 6; s.castShadow = false; }
    mesh(cyl(.035, .035, .05, 8), mat(0xc9d1db, { metalness: .6 }), 0, 0, 0, g).rotation.x = Math.PI / 2; return g; });
  const barre = (a, b, r = .02, m = cadreM) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const t = mesh(cyl(r, r, A.distanceTo(B), 6), m, 0, 0, 0, root);
    t.position.copy(A).lerp(B, .5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return t; };
  const ped = [-.05, .3, 0], selle = [-.22, .82, 0], dir = [.36, .86, 0];
  const cadre = [barre([-.52, R, 0], ped), barre(ped, selle), barre(selle, dir), barre(ped, [.33, .72, 0], .028), barre([-.52, R, 0], [-.2, .74, 0], .014), barre(dir, [.52, R, 0], .018)];
  mesh(box(.22, .04, .1), mat(COMMUN.pneu), selle[0] - .02, selle[1] + .04, 0, root);
  barre([.36, .86, 0], [.33, .98, 0], .014, acier()); mesh(cyl(.014, .014, .42, 6), mat(COMMUN.pneu), .33, .98, 0, root).rotation.x = Math.PI / 2;
  const batterie = mesh(box(.3, .075, .075), mat(PAL.accent, { roughness: .5 }), .15, .52, 0, root); batterie.rotation.z = .95;
  const moteur = mesh(cyl(.085, .085, .09, 10), mat(0x3b4a5e, { metalness: .4 }), ped[0], ped[1], 0, root); moteur.rotation.x = Math.PI / 2;
  return { root, roues, batterie, moteur, cadre, rouler: (d) => roues.forEach(r => { r.rotation.z = -d / R; }) };
}
/** Petite voiture électrique low-poly (avance vers +x). o: { couleur, l=.9 } Retour : { root, roues[], rouler(d), phares(k) } */
export function voiture(o = {}) {
  const l = o.l ?? .9, k = l / .9; const root = place(new THREE.Group(), o); const c = mat(o.couleur ?? PAL.clair, { roughness: .4 });
  mesh(box(.9 * k, .2 * k, .42 * k), c, 0, .2 * k, 0, root); const hab = mesh(box(.5 * k, .17 * k, .38 * k), mat(0x16202c, { roughness: .2, metalness: .4 }), -.04 * k, .38 * k, 0, root);
  mesh(box(.46 * k, .02 * k, .4 * k), c, -.04 * k, .475 * k, 0, root); void hab;
  const roues = []; [[-.28, 1], [.28, 1], [-.28, -1], [.28, -1]].forEach(([x, s]) => { const g = group(root, x * k, .1 * k, s * .2 * k); mesh(cyl(.1 * k, .1 * k, .07 * k, 10), mat(COMMUN.pneu), 0, 0, 0, g).rotation.x = Math.PI / 2; roues.push(g); });
  const pm = matGlow(0xfff3c4, 0x8a8f96); mesh(box(.02 * k, .05 * k, .3 * k), pm, .455 * k, .22 * k, 0, root).castShadow = false;
  mesh(box(.12 * k, .03 * k, .02), mat(PAL.accent), -.2 * k, .25 * k, .215 * k, root).castShadow = false; // trappe de charge
  return { root, roues, rouler: (d) => roues.forEach(r => { r.rotation.z = -d / (.1 * k); }), phares: (v) => pm.userData.set(v) };
}

// =========================================================================== BÂTIMENTS
/** Immeuble low-poly à fenêtres éclairables. o: { w=.6, h=1.2, d=.6, couleur=PAL.clair, etages, toit:'plat'|'vert'|'pente', seed }
 *  Origine au sol : faire pousser avec root.scale.y (0 → 1). Retour : { root, h, allumer(k 0..1), toit (groupe au sommet, pour poser PV/antenne) } */
export function batiment(o = {}) {
  const w = o.w ?? .6, h = o.h ?? 1.2, d = o.d ?? .6; const root = place(new THREE.Group(), o); const R = prng(o.seed ?? 1);
  const et = o.etages ?? Math.max(2, Math.round(h / .22)), nb = Math.max(2, Math.round(w / .16));
  const cw = 32, chh = 32; const murC = hex(o.couleur ?? PAL.clair);
  const lit = []; for (let i = 0; i < et * nb; i++) lit.push(R());
  const draw = (g, W2, H2, emis) => { g.fillStyle = emis ? '#000' : murC; g.fillRect(0, 0, W2, H2);
    for (let j = 0; j < et; j++) for (let i = 0; i < nb; i++) { const x = i * cw + 7, y = j * chh + 7;
      g.fillStyle = emis ? (lit[j * nb + i] > .3 ? '#ffd98a' : '#3a3320') : '#22364f'; g.fillRect(x, y, cw - 14, chh - 12); } };
  const map = canvasTex(nb * cw, et * chh, (g, W2, H2) => draw(g, W2, H2, false)); const em = canvasTex(nb * cw, et * chh, (g, W2, H2) => draw(g, W2, H2, true));
  [map, em].forEach(t => { t.magFilter = THREE.NearestFilter; });
  const face = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .8 });
  const uni = mat(o.couleur ?? PAL.clair);
  const corps = mesh(box(w, h, d), [face, face, uni, uni, face, face], 0, h / 2, 0, root);
  const toit = group(root, 0, h, 0);
  if (o.toit === 'vert') { mesh(box(w * .96, .04, d * .96), mat(PAL.vegetation), 0, .02, 0, toit); mesh(ico(.09, 0), mat(PAL.vegetation), -w * .25, .1, d * .2, toit); mesh(ico(.07, 0), mat(PAL.vegetation), w * .2, .08, -d * .2, toit); }
  else if (o.toit === 'pente') { const t = mesh(cyl(.001, Math.max(w, d) * .76, .3, 4), mat(PAL.accent, { roughness: .7 }), 0, .15, 0, toit); t.rotation.y = Math.PI / 4; t.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); }
  else { mesh(box(w + .04, .04, d + .04), mat(PAL.meubleFonce), 0, .02, 0, toit); }
  return { root, corps, h, w, d, toit, allumer: (k) => { face.emissiveIntensity = k * 1.3; } };
}
/** Maison domotique simple (projet STI2D). Façade vers +z.
 *  Retour : { root, porte(k), portail(k), lumiere(k), ventilo(angle), coffre(k), points:{porte,portail,lampe,ventilo,coffre} (ancres locales pour étiquettes) } */
export function maisonDomotique(o = {}) {
  const root = place(new THREE.Group(), o); const mur = mat(PAL.clair), toitM = mat(PAL.accent, { roughness: .7 });
  mesh(box(2.6, .06, 2.4), mat(PAL.meubleFonce), 0, .03, .3, root); // dalle / jardin
  const W2 = 1.5, Hm = .9, D2 = 1.1; const mz = -.2;
  // murs (façade avant ouverte par une porte : 3 pans)
  mesh(box(W2, Hm, .05), mur, 0, Hm / 2 + .06, mz - D2 / 2, root);
  [-1, 1].forEach(s => mesh(box(.05, Hm, D2), mur, s * W2 / 2, Hm / 2 + .06, mz, root));
  mesh(box(.5, Hm, .05), mur, -.5, Hm / 2 + .06, mz + D2 / 2, root); mesh(box(.62, Hm, .05), mur, .44, Hm / 2 + .06, mz + D2 / 2, root);
  mesh(box(.38, Hm - .62, .05), mur, -.06, .06 + .62 + (Hm - .62) / 2, mz + D2 / 2, root);
  // toit à deux pans
  [-1, 1].forEach(s => { const t = mesh(box(W2 * .62, .05, D2 + .2), toitM, s * W2 * .26, Hm + .06 + .2, mz, root); t.rotation.z = -s * .62; });
  [-1, 1].forEach(s => { const g = new THREE.Shape(); g.moveTo(-W2 / 2, 0); g.lineTo(W2 / 2, 0); g.lineTo(0, .52); g.closePath();
    mesh(new THREE.ShapeGeometry(g), mat(PAL.clair, { side: THREE.DoubleSide }), 0, Hm + .06, mz + s * D2 / 2, root); });
  // porte battante
  const pg = group(root, -.25, .06, mz + D2 / 2 + .01); const pm = mesh(box(.36, .6, .035), mat(PAL.primaire), .18, .3, 0, pg); mesh(sph(.02, 6, 5), mat(PAL.accent), .3, .3, .03, pg); void pm;
  // fenêtre éclairable
  const fm = matGlow(0xffe2a0, 0x22364f); mesh(box(.36, .3, .02), fm, .46, .56, mz + D2 / 2 + .03, root).castShadow = false;
  const lum = new THREE.PointLight(0xffd98a, 0, 3, 1.5); lum.position.set(0, .6, mz); root.add(lum);
  const lampeH = glow(0xffe2a0, .7, root); lampeH.position.set(.46, .56, mz + D2 / 2 + .1);
  // ventilateur (pignon gauche)
  const vg = group(root, -W2 / 2 - .03, .62, mz); vg.rotation.y = -Math.PI / 2; mesh(cyl(.17, .17, .03, 12), mat(PAL.neutre), 0, 0, 0, vg).rotation.x = Math.PI / 2;
  const hel = group(vg, 0, 0, .025); for (let i = 0; i < 4; i++) { const p = mesh(box(.05, .14, .008), mat(PAL.clair), 0, .075, 0, group(hel)); p.parent.rotation.z = i * Math.PI / 2; p.rotation.y = .4; }
  // portail coulissant + clôture
  const cl = mat(PAL.neutre); [-1.25, 1.25].forEach(x => mesh(box(.06, .4, .06), cl, x, .26, 1.4, root)); mesh(box(1.0, .3, .03), cl, -.72, .24, 1.4, root); mesh(box(.3, .3, .03), cl, 1.08, .24, 1.4, root);
  const portail = mesh(box(.75, .3, .03), mat(PAL.accent, { roughness: .6 }), .55, .24, 1.43, root);
  // coffre-fort (dans la maison, visible porte ouverte) : petit cube à porte lumineuse
  const cf = group(root, .1, .06, mz - .2); mesh(box(.26, .26, .22), mat(0x3b4a5e, { metalness: .5 }), 0, .13, 0, cf); const cfm = matGlow(COMMUN.vertLed, 0x802020);
  mesh(box(.05, .05, .01), cfm, .06, .16, .115, cf).castShadow = false;
  return { root,
    porte: (k) => { pg.rotation.y = -k * 1.9; }, portail: (k) => { portail.position.x = lerp(.55, -.2, k); },
    lumiere: (k) => { fm.userData.set(k); lum.intensity = k * 2.5; lampeH.material.opacity = k * .7; },
    ventilo: (a) => { hel.rotation.z = a; }, coffre: (k) => { cfm.userData.set(k); },
    points: { porte: new THREE.Vector3(-.07, .5, mz + D2 / 2), portail: new THREE.Vector3(.4, .45, 1.43), lampe: new THREE.Vector3(.46, .75, mz + D2 / 2), ventilo: new THREE.Vector3(-W2 / 2 - .1, .85, mz), coffre: new THREE.Vector3(.1, .4, mz - .2) } };
}

// =========================================================================== FABRICATION
/** Imprimante 3D de bureau. o: { echelle }
 *  Retour : { root, tete, piece, imprimer(k 0..1, t) : la pièce monte couche par couche, la tête fait des allers-retours } */
export function imprimante3D(o = {}) {
  const root = place(new THREE.Group(), o); const noir = mat(0x2b3f5c);
  mesh(box(.5, .04, .4), noir, 0, .02, 0, root);
  [[-.23, -.17], [.23, -.17]].forEach(([x, z]) => mesh(box(.04, .5, .04), noir, x, .27, z, root));
  mesh(box(.5, .05, .06), noir, 0, .5, -.17, root);
  const portique = group(root, 0, .44, -.1); mesh(box(.46, .02, .02), acier(), 0, 0, -.05, portique);
  const tete = mesh(box(.08, .08, .1), mat(PAL.accent), .05, 0, 0, portique);
  mesh(cone(.012, .03, 6), mat(0xc9d1db, { metalness: .7 }), 0, -.055, 0, tete).rotation.x = Math.PI;
  mesh(box(.3, .012, .3), mat(0xc9d1db, { metalness: .4 }), 0, .046, 0, root);
  const pieceG = group(root, 0, .052, 0); const piece = mesh(box(.18, .12, .18), mat(PAL.clair), 0, .06, 0, pieceG);
  const imprimer = (k, t = 0) => { k = clamp(k); pieceG.scale.y = Math.max(.02, k); portique.position.y = .1 + .12 * k + .07; tete.position.x = Math.sin(t * 5) * .08 * (k < 1 ? 1 : 0); tete.position.z = Math.cos(t * 3.1) * .03 * (k < 1 ? 1 : 0) + .1; };
  imprimer(1);
  return { root, tete, piece, pieceG, imprimer };
}

// =========================================================================== PISTE (suiveur de ligne)
/** Piste noire fermée posée à plat (ruban le long d'une courbe). pts : [[x,z],...] dans le repère du parent.
 *  o: { largeur=.035, y=.004, couleur=noir } Retour : { root, courbe (CatmullRomCurve3 fermée), longueur,
 *    en(u) → { p: Vector3 local, cap: angle de lacet } pour u dans [0,1[ (abscisse curviligne normalisée) } */
export function piste(pts, o = {}) {
  const y = o.y ?? .004, lw = (o.largeur ?? .035) / 2;
  const courbe = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), true, 'catmullrom', .5);
  const N = o.seg ?? 160; const pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N; const p = courbe.getPointAt(u % 1), tg = courbe.getTangentAt(u % 1); const nx = tg.z, nz = -tg.x;
    pos.push(p.x + nx * lw, y, p.z + nz * lw, p.x - nx * lw, y, p.z - nz * lw); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const root = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: o.couleur ?? 0x10151c, roughness: .9, side: THREE.DoubleSide })); root.receiveShadow = true;
  if (o.parent) o.parent.add(root);
  const en = (u) => { u = ((u % 1) + 1) % 1; const p = courbe.getPointAt(u), tg = courbe.getTangentAt(u); return { p, cap: Math.atan2(tg.x, tg.z), tg }; };
  return { root, courbe, longueur: courbe.getLength(), en };
}
