// kit/extra/s789_metiers.js — tenues et accessoires de métiers pour les scènes S8 (et réutilisables) :
//   tenues à poser sur un élève (characters.eleve) : casqueChantier, gilet, blouse, casqueAudio, lunettesProtection
//   accessoires : avion, tablette, cle, microscope, moniteurECG, brasRobot, machine, cadenasEcran (dessin d'écran)
// Toutes les tenues renvoient { root, montrer(k) } : k = 0..1 (apparition par échelle, rien n'est recréé).
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import { TAU, clamp, lerp, mat, matBasic, mesh, box, cyl, sph, group, canvasTex, noShadow, rrect } from '../core.js';

const montreur = (root) => (k) => { root.visible = k > .001; root.scale.setScalar(Math.max(.001, k)); };

// =========================================================================== TENUES
/** Casque de chantier (sur la tête d'un élève). */
export function casqueChantier(E, o = {}) {
  const root = group(E.head, 0, .05, 0); const m = mat(o.couleur ?? 0xf6f8fb, { roughness: .45 });
  const dome = new THREE.SphereGeometry(.195, 12, 6, 0, TAU, 0, Math.PI / 2); dome.scale(1, .82, 1.08);
  mesh(dome, m, 0, 0, -.005, root); const bord = mesh(cyl(.235, .235, .016, 14), m, 0, .005, .03, root); bord.scale.z = 1.12;
  mesh(box(.035, .03, .34), mat(o.bande ?? PAL.accent), 0, .155, 0, root);
  noShadow(root); return { root, montrer: montreur(root) };
}
/** Gilet haute visibilité (sur le buste). */
export function gilet(E, o = {}) {
  const f = E.o.fille; const root = group(E.spine, 0, 0, 0);
  const g = cyl(f ? .185 : .21, f ? .178 : .182, .44, 7); g.scale(1, 1, .72);
  mesh(g, mat(o.couleur ?? PAL.accent, { roughness: .6 }), 0, .24, 0, root);
  [.14, .3].forEach(y => { const b = cyl(f ? .188 : .213, f ? .186 : .208, .035, 7); b.scale(1, 1, .73); mesh(b, mat(0xe8eef6, { roughness: .3, metalness: .3 }), 0, y, 0, root); });
  noShadow(root); return { root, montrer: montreur(root) };
}
/** Blouse blanche : pans de la blouse sur le bassin + revers ; la couleur du haut passe au blanc (bras compris). */
export function blouse(E, o = {}) {
  const blanc = o.couleur ?? 0xf4f7fb; const f = E.o.fille;
  const root = group(E.pelvis, 0, 0, 0);
  const pan = cyl(f ? .19 : .21, f ? .25 : .26, .46, 8, true); pan.scale(1, 1, .74);
  const pm = mat(blanc, { side: THREE.DoubleSide }); mesh(pan, pm, 0, -.17, 0, root);
  const rev = group(E.spine, 0, 0, 0);
  [-1, 1].forEach(s => { const r = mesh(box(.045, .26, .02), mat(PAL.trait), s * .05, .36, (f ? .125 : .145), rev); r.rotation.z = s * .32; });
  mesh(box(.06, .07, .012), mat(0xe3e9f2), -.1, .3, (f ? .123 : .143), rev); mesh(box(.012, .07, .014), mat(PAL.vif), -.08, .33, (f ? .128 : .148), rev);
  noShadow(root); noShadow(rev);
  const torse = E.spine.children.find(c => c.isMesh); const haut = torse.material; const c0 = haut.color.clone(); const cB = new THREE.Color(blanc);
  return { root, montrer: (k) => { const v = k > .5; root.visible = rev.visible = v; root.scale.setScalar(v ? Math.max(.001, k) : .001); haut.color.copy(c0).lerp(cB, v ? 1 : 0); } };
}
/** Casque audio (sur la tête). */
export function casqueAudio(E, o = {}) {
  const root = group(E.head, 0, 0, 0); const m = mat(o.couleur ?? 0x24303f);
  mesh(new THREE.TorusGeometry(.19, .02, 5, 14, Math.PI), m, 0, .02, 0, root);
  [-1, 1].forEach(s => { mesh(cyl(.06, .06, .045, 10), m, s * .185, -.01, 0, root).rotation.z = Math.PI / 2; mesh(cyl(.035, .035, .05, 8), mat(PAL.accent), s * .2, -.01, 0, root).rotation.z = Math.PI / 2; });
  const micro = mesh(cyl(.007, .007, .16, 5), m, -.17, -.08, .07, root); micro.rotation.set(1.1, 0, .2);
  noShadow(root); return { root, montrer: montreur(root) };
}
/** Lunettes de protection (sur la tête). */
export function lunettesProtection(E) {
  const root = group(E.head, 0, 0, 0);
  mesh(box(.27, .065, .04), mat(0xbfe3ff, { transparent: true, opacity: .55, roughness: .1 }), 0, 0, .16, root);
  mesh(box(.33, .02, .3), mat(0x24303f), 0, .0, .0, root).scale.set(1, 1, 1);
  noShadow(root); return { root, montrer: montreur(root) };
}

// =========================================================================== ACCESSOIRES
/** Petit avion (maquette), nez vers +z. */
export function avion(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); const b = mat(0xf2f6fa, { roughness: .4 }), a = mat(o.couleur ?? PAL.vif);
  mesh(cyl(.045, .03, .5, 8), b, 0, 0, 0, root).rotation.x = Math.PI / 2;
  const nez = mesh(new THREE.ConeGeometry(.045, .1, 8), b, 0, 0, .3, root); nez.rotation.x = Math.PI / 2;
  mesh(box(.62, .014, .12), a, 0, -.01, .02, root); mesh(box(.22, .012, .07), a, 0, 0, -.22, root);
  mesh(box(.012, .1, .08), a, 0, .05, -.22, root);
  [-1, 1].forEach(s => mesh(cyl(.022, .022, .08, 8), mat(PAL.neutre), s * .15, -.035, .05, root).rotation.x = Math.PI / 2);
  noShadow(root); if (o.echelle) root.scale.setScalar(o.echelle); return { root, montrer: montreur(root) };
}
/** Tablette (écran dessiné une fois : plan de bâtiment / planning). */
export function tablette(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh(box(.3, .21, .016), mat(0x24303f), 0, 0, 0, root);
  const tex = canvasTex(300, 210, (g, w, h) => { g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h);
    g.strokeStyle = hex(PAL.ecranTrait); g.lineWidth = 3; g.strokeRect(30, 40, 120, 130); g.strokeRect(150, 90, 90, 80); g.beginPath(); g.moveTo(30, 40); g.lineTo(90, 12); g.lineTo(150, 40); g.stroke();
    [[160, 20, 110], [160, 44, 70], [190, 64, 80]].forEach(([x, y, l], i) => { g.fillStyle = i === 1 ? hex(PAL.accent) : hex(PAL.vif); g.fillRect(x, y, l, 12); }); });
  const e = mesh(new THREE.PlaneGeometry(.27, .18), matBasic(0xffffff, { map: tex }), 0, 0, .009, root);
  noShadow(root); void e; return { root, montrer: montreur(root) };
}
/** Clé plate. */
export function cle(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); const m = mat(PAL.metal, { metalness: .6, roughness: .35 });
  mesh(box(.035, .22, .014), m, 0, 0, 0, root); const t = mesh(new THREE.TorusGeometry(.04, .016, 5, 10, Math.PI * 1.45), m, 0, .13, 0, root); t.rotation.z = -.5;
  noShadow(root); return { root, montrer: montreur(root) };
}
/** Microscope (sur une paillasse). */
export function microscope(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); const c = mat(0xf2f6fa, { roughness: .4 }), s = mat(0x24303f);
  mesh(box(.2, .03, .24), c, 0, .015, 0, root); const bras = mesh(box(.05, .3, .06), c, 0, .17, -.08, root); bras.rotation.x = .15;
  mesh(box(.15, .015, .13), s, 0, .12, .02, root);
  const tube = mesh(cyl(.03, .035, .2, 10), s, 0, .27, .0, root); tube.rotation.x = -.45;
  mesh(cyl(.022, .022, .07, 8), mat(PAL.accent), 0, .385, -.06, root).rotation.x = -.45;
  mesh(cyl(.02, .015, .06, 8), mat(PAL.metal, { metalness: .6 }), 0, .17, .04, root);
  noShadow(root); return { root, montrer: montreur(root) };
}
/** Moniteur ECG (écran redessiné : draw(t, k)). */
export function moniteurECG(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh(box(.36, .26, .08), mat(0xe3e9f2), 0, .17, 0, root); mesh(box(.06, .06, .06), mat(PAL.neutre), 0, .02, 0, root);
  const tex = canvasTex(256, 180); const scr = mesh(new THREE.PlaneGeometry(.3, .2), matBasic(0xffffff, { map: tex }), 0, .17, .042, root); void scr;
  const g = tex.userData.ctx;
  const draw = (t) => { g.fillStyle = '#081a2a'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#3dff8a'; g.lineWidth = 4; g.beginPath();
    for (let x = 0; x <= 256; x += 4) { const u = ((x / 256) * 2 - t * .9) % 1; const ph = (u + 1) % 1; const y = 100 - (ph > .42 && ph < .46 ? 60 : ph > .46 && ph < .5 ? -34 : ph > .3 && ph < .36 ? 8 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.fillStyle = '#3dff8a'; g.font = '700 34px Inter, system-ui, sans-serif'; g.fillText('72', 190, 44); g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(170, 32, 8, 0, TAU); g.fill(); tex.needsUpdate = true; };
  draw(0); noShadow(root); return { root, draw, montrer: montreur(root) };
}
/** Bras robot 3 axes + pince. poser(base, epaule, coude, pince 0..1). */
export function brasRobot(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); const c = mat(o.couleur ?? PAL.accent, { roughness: .45 }), s = mat(0x3b4a5e);
  mesh(cyl(.11, .13, .06, 10), s, 0, .03, 0, root); const base = group(root, 0, .06, 0); mesh(cyl(.07, .08, .08, 10), c, 0, .04, 0, base);
  const ep = group(base, 0, .09, 0); mesh(sph(.045, 8, 6), s, 0, 0, 0, ep); mesh(box(.05, .26, .05), c, 0, .13, 0, ep);
  const co = group(ep, 0, .26, 0); mesh(sph(.04, 8, 6), s, 0, 0, 0, co); mesh(box(.045, .2, .045), c, 0, .1, 0, co);
  const poignet = group(co, 0, .2, 0); mesh(box(.08, .03, .05), s, 0, .015, 0, poignet);
  const doigts = [-1, 1].map(k => { const d = group(poignet, k * .025, .03, 0); mesh(box(.015, .07, .03), mat(PAL.metal, { metalness: .5 }), 0, .035, 0, d); return d; });
  noShadow(root);
  const poser = (b, e, cc, p) => { base.rotation.y = b; ep.rotation.z = e; co.rotation.z = cc; poignet.rotation.z = -(e + cc) * .5; doigts.forEach((d, i) => { d.position.x = (i ? 1 : -1) * lerp(.012, .032, p); }); };
  poser(0, .3, .9, 1); return { root, poser, poignet, montrer: montreur(root) };
}
/** Machine avec engrenage (technicien·ne). tourner(angle), voyant(k). */
export function machine(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh(box(.38, .26, .26), mat(PAL.neutre, { metalness: .3 }), 0, .13, 0, root); mesh(box(.3, .04, .2), mat(0x3b4a5e), 0, .28, 0, root);
  const roue = group(root, 0, .17, .14); const gm = mat(PAL.accent, { metalness: .3, roughness: .4 });
  mesh(cyl(.085, .085, .03, 12), gm, 0, 0, 0, roue).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const d = mesh(box(.03, .03, .03), gm, Math.cos(a) * .1, Math.sin(a) * .1, 0, roue); d.rotation.z = a; }
  mesh(cyl(.025, .025, .04, 8), mat(0x3b4a5e), 0, 0, .01, roue).rotation.x = Math.PI / 2;
  const vm = new THREE.MeshStandardMaterial({ color: 0x2a3a2a, emissive: COMMUN.vertLed, emissiveIntensity: 0 });
  mesh(sph(.02, 8, 6), vm, .14, .22, .131, root);
  noShadow(root);
  return { root, tourner: (a) => { roue.rotation.z = a; }, voyant: (k) => { vm.emissiveIntensity = k * 1.6; }, montrer: montreur(root) };
}
/** Dessin d'écran pour portable.draw : code qui défile puis cadenas qui se ferme (o.k = 0..1). */
export function cadenasEcran(g, w, h, t, o = {}) {
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h); const k = clamp(o.k ?? 0);
  g.font = '600 22px monospace'; for (let i = 0; i < 9; i++) { g.fillStyle = rgba(i % 3 ? PAL.ecranTrait : PAL.accent, .55); g.fillRect(24, 22 + i * 26, 60 + ((i * 53 + Math.floor(t * 6)) % 7) * 26, 12); }
  const cx = w * .68, cy = h * .56; g.fillStyle = k > .99 ? '#25b46a' : hex(PAL.accent); rrect(g, cx - 62, cy - 30, 124, 96, 14); g.fill();
  g.strokeStyle = g.fillStyle; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy - 30 - 30 * (1 - k), 40, Math.PI, 0); g.stroke();
  g.fillStyle = hex(PAL.ecran); g.beginPath(); g.arc(cx, cy + 10, 12, 0, TAU); g.fill(); g.fillRect(cx - 5, cy + 10, 10, 30);
}
