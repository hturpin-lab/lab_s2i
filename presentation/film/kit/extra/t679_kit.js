// kit/extra/t679_kit.js — props et outils propres aux scènes T6, T7, T9 (STI2D). Préfixe t679_.
// Rien n'est animé tout seul : la scène pilote tout dans update(t).
//   epingle(ov, html, css)          carte HTML lisible ancrée sur un point 3D (taille fixe à l'écran, bornée au cadre)
//   casqueChantier(E, couleur)      casque de chantier posé sur la tête d'un·e élève (characters.eleve)
//   gilet(E, couleur)               gilet haute visibilité (bandes réfléchissantes) sur le buste
//   diplome({parent})               rouleau de diplôme (ruban orange)
//   theodolite({parent,x,z,ry})     appareil de géomètre sur trépied → { root, tete }
//   grue({parent,x,z,h,fleche})     grue de chantier → { root, tourner(a), crochet(y), charge }
//   rackReseau({parent})            baie réseau à LED → { root, leds(t, k) }
//   carteElec({parent})             carte électronique + composants → { root, led(k) }
//   drapeau({parent,h,texte})       mât + drapeau texte → { root, flotter(t, k) }
import * as THREE from 'three';
import { PAL, COMMUN, hex } from '../palette.js';
import { W, H, TAU, clamp, mat, matGlow, mesh, box, cyl, cone, sph, group, canvasTex, noShadow, rrect } from '../core.js';

const place = (g, o) => { if (o.parent) o.parent.add(g); g.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); g.rotation.y = o.ry ?? 0; if (o.echelle) g.scale.setScalar(o.echelle); return g; };

/** Carte HTML épinglée sur un point 3D. it.suivre(posMonde, camera, k, { ax=.5, ay=1, dx=0, dy=0, ech }) :
 *  (ax, ay) = point de la carte posé sur l'ancre (0..1 ; .5/1 = milieu du bas). Bornée à 40 px des bords. */
export function epingle(ov, html, css = {}) {
  const it = ov.el(html, { left: '0px', top: '0px', transformOrigin: '50% 100%', ...css }, 't679-epingle');
  let w = 0, h = 0; const v = new THREE.Vector3();
  it.suivre = (pos, camera, k = 1, o = {}) => {
    if (k <= .001) return it.voir(0);
    if (it._mode !== 's') { it.el.style.transformOrigin = '50% 100%'; it._mode = 's'; }
    if (!w) { w = it.el.offsetWidth; h = it.el.offsetHeight; }
    camera.updateMatrixWorld(); v.copy(pos).project(camera);
    const sx = (v.x * .5 + .5) * W, sy = (-v.y * .5 + .5) * H;
    it.x = Math.round(clamp(sx - w * (o.ax ?? .5) + (o.dx || 0), 40, W - 40 - w)); it.y = Math.round(clamp(sy - h * (o.ay ?? 1) + (o.dy || 0), 40, H - 40 - h)); // pixel entier : texte net
    return it.voir(k, { ech: o.ech });
  };
  /** Place la carte à une position écran fixe (px, coin haut-gauche). */
  it.fixe = (x, y, k = 1, o = {}) => { if (it._mode !== 'f') { it.el.style.transformOrigin = '0 0'; it._mode = 'f'; } it.x = x; it.y = y; return it.voir(k, o); };
  return it;
}

/** Casque de chantier sur la tête (E = eleve()). */
export function casqueChantier(E, couleur = PAL.accent) {
  const m = mat(couleur, { roughness: .45 }); const g = group(E.head, 0, .085, -.02);
  const dome = mesh(new THREE.SphereGeometry(.19, 10, 6, 0, TAU, 0, Math.PI / 2), m, 0, 0, 0, g); dome.scale.set(1, .82, 1.1);
  mesh(cyl(.225, .225, .012, 14), m, 0, .004, .03, g).scale.set(1, 1, 1.08);
  mesh(box(.036, .026, .36), m, 0, .152, 0, g);
  noShadow(g); g.rotation.x = -.12; return g;
}
/** Gilet haute visibilité sur le buste. */
export function gilet(E, couleur = 0xf7d038) {
  const fille = !!E.o.fille; const r1 = fille ? .185 : .21, r2 = fille ? .175 : .18;
  const g = group(E.spine, 0, 0, 0);
  const geo = cyl(r1, r2, .36, 7); geo.scale(1, 1, .74);
  mesh(geo, mat(couleur, { roughness: .6 }), 0, .27, 0, g);
  const bg = cyl(r1 + .006, r1 + .002, .035, 7); bg.scale(1, 1, .74);
  [.2, .3].forEach(y => mesh(bg, mat(0xdfe7ee, { metalness: .5, roughness: .25 }), 0, y, 0, g));
  noShadow(g); return g;
}
/** Rouleau de diplôme (axe x). */
export function diplome(o = {}) {
  const root = place(new THREE.Group(), o);
  const r = mesh(cyl(.03, .03, .26, 8), mat(0xfbf6e6, { roughness: .7 }), 0, 0, 0, root); r.rotation.z = Math.PI / 2;
  const n = mesh(cyl(.034, .034, .03, 8), mat(PAL.accent), 0, 0, 0, root); n.rotation.z = Math.PI / 2;
  noShadow(root); return { root };
}
/** Théodolite de géomètre sur trépied. Tête orientable : tete.rotation.y */
export function theodolite(o = {}) {
  const root = place(new THREE.Group(), o); const h = o.h ?? 1.25; const pied = mat(0xc9a24a, { roughness: .6 });
  [0, 1, 2].forEach(i => { const a = i / 3 * TAU; const l = mesh(cyl(.014, .02, h, 5), pied, Math.cos(a) * .17, h / 2, Math.sin(a) * .17, root); l.rotation.set(Math.sin(a) * .16, 0, -Math.cos(a) * .16); });
  mesh(cyl(.07, .06, .04, 8), mat(0x3b4a5e), 0, h + .01, 0, root);
  const tete = group(root, 0, h + .03, 0);
  mesh(box(.12, .14, .1), mat(0xf2c230, { roughness: .4 }), 0, .08, 0, tete);
  const lun = mesh(cyl(.03, .034, .2, 8), mat(0x2b3a4f), 0, .16, .02, tete); lun.rotation.x = Math.PI / 2;
  noShadow(root); return { root, tete };
}
/** Grue de chantier. tourner(a) : rotation de la flèche ; crochet(y) : hauteur du crochet (m sous la flèche). */
export function grue(o = {}) {
  const root = place(new THREE.Group(), o); const h = o.h ?? 2.2, F = o.fleche ?? 1.5; const jaune = mat(o.couleur ?? PAL.accent, { roughness: .5 });
  mesh(box(.12, h, .12), jaune, 0, h / 2, 0, root);
  mesh(box(.3, .08, .3), mat(0x3b4a5e), 0, .04, 0, root);
  const tete = group(root, 0, h, 0);
  mesh(box(F + .5, .07, .07), jaune, F / 2 - .25, .05, 0, tete);
  mesh(box(.22, .14, .14), mat(0x8a96a3), -.5, .02, 0, tete);
  mesh(cone(.06, .26, 4), jaune, 0, .2, 0, tete);
  const chariot = group(tete, F * .8, 0, 0);
  const cable = mesh(cyl(.005, .005, 1, 4), mat(0x2b2f36), 0, -.5, 0, chariot); cable.castShadow = false;
  const crochetG = group(chariot, 0, -1, 0); mesh(box(.05, .06, .05), mat(0x2b2f36), 0, 0, 0, crochetG);
  const charge = group(crochetG, 0, -.04, 0);
  noShadow(tete);
  return { root, tete, chariot, charge, tourner: (a) => { tete.rotation.y = a; }, crochet: (y, xF) => { cable.scale.y = y; cable.position.y = -y / 2; crochetG.position.y = -y; if (xF !== undefined) chariot.position.x = xF; } };
}
/** Baie réseau (serveur) avec rangées de LED. leds(t, k) : clignotement. */
export function rackReseau(o = {}) {
  const root = place(new THREE.Group(), o); const hh = o.h ?? 1.0;
  mesh(box(.42, hh, .4), mat(0x22303d, { roughness: .5 }), 0, hh / 2, 0, root);
  const tex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#18222c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = '#2c3a48'; rrect(g, 8, 8 + i * 31, w - 16, 25, 4); g.fill(); g.fillStyle = '#0f151b'; for (let k = 0; k < 6; k++) g.fillRect(16 + k * 13, 16 + i * 31, 8, 9); } });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.36, hh * .92), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 })); f.position.set(0, hh / 2, .201); root.add(f);
  const L = []; const cols = [COMMUN.vertLed, PAL.accent, 0x5fb0ff];
  for (let i = 0; i < 4; i++) { const m = matGlow(cols[i % 3], 0x223040); const led = mesh(box(.04, .018, .01), m, .12, hh * .9 - i * hh * .2, .205, root); led.castShadow = false; L.push(m); }
  return { root, leds: (t, k = 1) => L.forEach((m, i) => m.userData.set(k * (Math.sin(t * (5 + i * 1.7) + i * 2) > -.2 ? 1 : .15))) };
}
/** Carte électronique avec composants + LED. */
export function carteElec(o = {}) {
  const root = place(new THREE.Group(), o);
  mesh(box(.34, .014, .24), mat(COMMUN.pcb, { roughness: .5 }), 0, .007, 0, root);
  [[-.08, .04, .1, .07, 0x1a1f26], [.07, -.05, .06, .06, 0x1a1f26], [.1, .06, .05, .03, 0xd6b25a], [-.1, -.07, .07, .03, 0xd6b25a]].forEach(([x, z, w, d, c]) => mesh(box(w, .02, d), mat(c), x, .024, z, root));
  mesh(cyl(.012, .012, .04, 6), mat(0x2b6cb0), 0, .034, -.06, root);
  const m = matGlow(COMMUN.vertLed, 0x335544); mesh(sph(.012, 6, 4), m, .13, .025, -.08, root);
  noShadow(root); return { root, led: (k) => m.userData.set(k) };
}
/** Mât + drapeau avec texte. flotter(t, k) : ondulation (k = 0..1 dépliement). */
export function drapeau(o = {}) {
  const root = place(new THREE.Group(), o); const h = o.h ?? 1.3, L = o.l ?? 1.0, Hh = L * .42;
  mesh(cyl(.016, .02, h, 6), mat(0xdfe7ee, { metalness: .4 }), 0, h / 2, 0, root);
  mesh(sph(.03, 6, 4), mat(PAL.accent), 0, h + .02, 0, root);
  const tex = canvasTex(512, 216, (g, w, hh) => { g.fillStyle = hex(o.fond ?? PAL.accent); g.fillRect(0, 0, w, hh);
    g.fillStyle = hex(o.encre ?? 0xffffff); let s = 92; g.font = `900 ${s}px Inter, system-ui, sans-serif`; const txt = o.texte ?? '';
    while (g.measureText(txt).width > w - 50 && s > 30) { s -= 4; g.font = `900 ${s}px Inter, system-ui, sans-serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, hh / 2 + 4); });
  const geo = new THREE.PlaneGeometry(L, Hh, 10, 1); geo.translate(L / 2, 0, 0);
  const base = geo.attributes.position.array.slice();
  const flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .7 })); flag.position.set(.02, h - Hh / 2 - .02, 0); root.add(flag); flag.castShadow = false;
  const flotter = (t, k = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 5 - t * 5) * .05 * (x / L)); } p.needsUpdate = true;
    flag.scale.set(Math.max(.001, k), 1, 1); flag.visible = k > .01; };
  flotter(0, 1);
  return { root, flag, flotter, h };
}
