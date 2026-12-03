// kit/extra/s56p_props.js — props des scènes SI S5 (défis réels), S6 (projets robots) et S+ (robot livreur de A à Z).
// Préfixe s56p_. N'importe que core.js / palette.js / props.js du kit. Rien n'est animé tout seul : tout est piloté par t.
//
//   fusion(parts)                 : fusionne des géométries statiques (couleurs par sommet) en UN maillage (économie d'appels)
//   ileReunion(scene, o)          : paysage réunionnais « nature sobre » : mer, côte, collines vertes, volcan fumant, palmiers,
//                                   route, ciel en dôme (assombrissable), soleil, arc-en-ciel
//   cyclone(scene, o)             : spirale nuageuse (sens horaire : hémisphère sud), nuages sombres, pluie
//   eolienneRabattable(o)         : éolienne bipale sur charnière, vérin, berceau : rabattre(k), tourner(a)
//   ombriere(o)                   : ombrière photovoltaïque + borne de recharge + câble qui se déroule
//   prothese(eleve, cote)         : main bionique fixée sur l'avant-bras d'un·e élève : serrer(k), pouce(k), vague(t,k), led(k)
//   mangue(o)                     : fruit low-poly
//   bulleTexte(scene, texte, o)   : bulle de dialogue avec texte (sprite face caméra)
//   jauge(scene, o)               : batterie qui se remplit (sprite)
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import {
  TAU, clamp, lerp, sstep, pulse, prog, backOut, mat, matBasic, matGlow, mesh, box, cyl, cone, ico, sph, group,
  canvasTex, prng, glow, tube, noShadow, rrect, sprite,
} from '../core.js';
import { panneauPV } from '../props.js';

// Couleurs « nature » universelles (sobres) : la charte bleue reste dans le ciel, la mer, les objets techniques.
export const NATURE = {
  herbe: 0x67a35a, herbe2: 0x568f4d, foret: 0x3f7845, foret2: 0x356a3c, roche: 0x75645b, roche2: 0x5f514b,
  sable: 0xe6d8ae, tronc: 0x8a6a48, palme: 0x4f9a55, route: 0x3a4250, beton: 0xc9d0d8,
};

// =========================================================================== fusion de géométries statiques
/** parts : [{ geo, couleur, pos:[x,y,z], rot:[x,y,z], ech:[x,y,z]|nombre }] → BufferGeometry non indexée (position, normal, color). */
export function fusion(parts) {
  const P = [], C = []; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(); const col = new THREE.Color();
  for (const it of parts) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    const ech = typeof it.ech === 'number' ? [it.ech, it.ech, it.ech] : (it.ech || [1, 1, 1]);
    m.compose(p.set(...(it.pos || [0, 0, 0])), q.setFromEuler(e.set(...(it.rot || [0, 0, 0]))), s.set(...ech));
    g.applyMatrix4(m); const a = g.attributes.position; col.set(it.couleur);
    for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); C.push(col.r, col.g, col.b); }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  out.computeVertexNormals(); return out;
}
const matVC = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, ...o });

/** Palmier pour fusion (parts). h : hauteur ; pench : inclinaison du tronc. */
function partsPalmier(x, z, h, R, pench = .12) {
  const out = []; const a0 = R() * TAU; const dx = Math.sin(a0) * pench * h, dz = Math.cos(a0) * pench * h;
  for (let k = 0; k < 3; k++) { const y0 = k * h / 3; out.push({ geo: cyl(.06 * h * (1 - k * .12), .075 * h * (1 - k * .12), h / 3 + .02, 5), couleur: NATURE.tronc, pos: [x + dx * (k + .5) / 3, y0 + h / 6, z + dz * (k + .5) / 3], rot: [Math.cos(a0) * pench, 0, -Math.sin(a0) * pench] }); }
  const tx = x + dx, tz = z + dz;
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(); const L = h * (.42 + R() * .1); const phi = 1.45 + R() * .5;
    const dir = [Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)];
    out.push({ geo: cone(.09 * h, L, 4), couleur: i % 2 ? NATURE.palme : NATURE.foret, pos: [tx + dir[0] * L / 2, h * .97 + dir[1] * L / 2, tz + dir[2] * L / 2], rot: [0, -a, -phi], ech: [1, 1, .35] }); }
  out.push({ geo: ico(.07 * h, 0), couleur: 0x6b4a2a, pos: [tx, h - .06 * h, tz] });
  return out;
}

// =========================================================================== PAYSAGE
/** Paysage réunionnais (côte Est stylisée). Repère : terre côté -x, mer côté +x (côte vers x≈7), caméra côté +z.
 *  o: { volcan:[x,z]=[-22,-66], route: z de la route (=0.4), seed }
 *  Retour : { root, ciel (dôme : ciel.material.color pour l'assombrir), mer, soleil, lave, fumee(t,k), palmiers[] (groupes à incliner),
 *             arc (arc-en-ciel : arc.material.opacity), route:{z, y} } */
export function ileReunion(scene, o = {}) {
  const root = group(scene); const R = prng(o.seed ?? 11);
  // ---- ciel en dôme (dégradé de la charte, assombrissable via material.color)
  const cielT = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, PAL.ciel[0]); gr.addColorStop(.38, PAL.ciel[1]); gr.addColorStop(.5, PAL.ciel[2]); gr.addColorStop(1, PAL.ciel[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(240, 24, 12), new THREE.MeshBasicMaterial({ map: cielT, side: THREE.BackSide, fog: false, depthWrite: false }));
  ciel.renderOrder = -10; root.add(ciel);
  // ---- soleil
  const soleil = new THREE.Mesh(new THREE.CircleGeometry(7, 28), new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false, transparent: true })); soleil.position.set(70, 62, -170); soleil.lookAt(0, 0, 0); root.add(soleil);
  const halo = glow(0xffe9a8, 40, root); halo.position.copy(soleil.position); halo.material.opacity = .55; soleil.userData.halo = halo;
  // ---- mer
  const mer = mesh(new THREE.PlaneGeometry(520, 520), mat(PAL.mer, { roughness: .3, metalness: .15, flatShading: false }), 60, -.06, -80, root); mer.rotation.x = -Math.PI / 2; mer.castShadow = false;
  // ---- terre : polygone côtier (x = côte en fonction de z) + liseré de sable
  const cote = [[9, 30], [7.5, 12], [8.6, 4], [7, -3], [10.5, -9], [12.5, -14], [9.5, -19], [6.5, -30], [5, -48], [2, -75], [-4, -120], [-20, -200]];
  const forme = (dx) => { const s = new THREE.Shape(); s.moveTo(-220, -30); cote.forEach(([x, z]) => s.lineTo(x + dx, -z)); s.lineTo(-220, 200); s.closePath(); return s; };
  const terre = mesh(new THREE.ShapeGeometry(forme(0), 2), mat(NATURE.herbe, { flatShading: false, roughness: .95 }), 0, .02, 0, root); terre.rotation.x = -Math.PI / 2; terre.castShadow = false;
  const sable = mesh(new THREE.ShapeGeometry(forme(1.3), 2), mat(NATURE.sable, { flatShading: false }), 0, -.01, 0, root); sable.rotation.x = -Math.PI / 2; sable.castShadow = false;
  // ---- route côtière (bande + pointillés)
  const RZ = o.route ?? .4;
  const rt = canvasTex(512, 32, (g, w, h) => { g.fillStyle = hex(NATURE.route); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 14, 34, 4);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 1, w, 2); g.fillRect(0, h - 3, w, 2); });
  rt.wrapS = THREE.RepeatWrapping; rt.repeat.set(12, 1);
  const route = mesh(new THREE.PlaneGeometry(64, 3.2), new THREE.MeshStandardMaterial({ map: rt, roughness: .9 }), -26, .035, RZ, root); route.rotation.x = -Math.PI / 2; route.castShadow = false;
  // ---- relief (fusionné) : collines vertes, forêts, remparts, volcan
  const parts = [];
  const [vx, vz] = o.volcan || [-22, -66];
  parts.push({ geo: cyl(3.2, 26, 19, 11), couleur: NATURE.roche, pos: [vx, 9.5, vz] });
  parts.push({ geo: cyl(22, 34, 5, 11), couleur: NATURE.herbe2, pos: [vx + 1, 2.5, vz + 2], rot: [0, .3, 0] });
  parts.push({ geo: cyl(6, 9, 3, 9), couleur: NATURE.roche2, pos: [vx - 1.5, 18.5, vz - 1] }); // cône sommital
  // coulée ancienne (traînée sombre)
  parts.push({ geo: box(3, .6, 22), couleur: NATURE.roche2, pos: [vx + 9, 5.6, vz + 6], rot: [.55, -.55, 0] });
  // collines (mornes) et pitons
  const coll = [[-8, -26, 7, 4.2], [-17, -32, 9, 6.5], [-3, -40, 8, 5], [-30, -38, 11, 9], [-40, -55, 14, 14], [6, -56, 10, 5], [-12, -48, 9, 7.5], [-48, -30, 12, 10], [-26, -22, 7, 3.6], [-2, -22, 5, 2.4], [10, -40, 7, 3.2]];
  coll.forEach(([x, z, r, h], i) => { parts.push({ geo: new THREE.SphereGeometry(r, 9, 6, 0, TAU, 0, Math.PI / 2), couleur: i % 3 === 0 ? NATURE.foret : i % 3 === 1 ? NATURE.herbe2 : NATURE.foret2, pos: [x, 0, z], ech: [1, h / r, .8], rot: [0, R() * 3, 0] }); });
  // pitons pointus au fond (relief réunionnais)
  [[-60, -90, 16, 30], [-36, -100, 12, 24], [-80, -70, 14, 20], [16, -95, 10, 12]].forEach(([x, z, r, h], i) => parts.push({ geo: cone(r, h, 7), couleur: i % 2 ? NATURE.foret2 : NATURE.foret, pos: [x, h / 2, z], rot: [0, R() * 3, 0] }));
  // bosquets (arbres ronds) dans les mornes
  for (let i = 0; i < 26; i++) { const x = -34 + R() * 38, z = -12 - R() * 24; if (x > 4 && z > -18) continue; const s = .9 + R() * 1.1;
    parts.push({ geo: cyl(.12 * s, .16 * s, 1.2 * s, 5), couleur: NATURE.tronc, pos: [x, .6 * s, z] });
    parts.push({ geo: ico(1.0 * s, 0), couleur: i % 2 ? NATURE.foret : NATURE.foret2, pos: [x, 1.7 * s, z], rot: [R(), R(), R()] }); }
  const relief = mesh(fusion(parts), matVC(), 0, 0, 0, root); relief.castShadow = false; relief.receiveShadow = true;
  // ---- lave + fumée
  const lave = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 1.3, flatShading: true });
  mesh(cyl(5.2, 5.2, .25, 9), lave, vx - 1.5, 20.05, vz - 1, root).castShadow = false;
  const fumM = mat(0xe9edf2, { transparent: true, opacity: .8, roughness: 1 });
  const puffs = []; for (let i = 0; i < 5; i++) { const p = mesh(ico(2.6, 0), fumM, vx - 1.5, 22, vz - 1, root); p.castShadow = false; puffs.push(p); }
  const fumee = (t, k = 1) => puffs.forEach((p, i) => { const u = ((t * .09 + i / 5) % 1); p.position.set(vx - 1.5 + u * 9, 21 + u * 13, vz - 1 - u * 3); p.scale.setScalar((.6 + u * 1.6) * k); p.rotation.set(u * 2, i, u); p.visible = k > .01; });
  // ---- palmiers le long de la côte (fusionnés par paires de groupes pour pouvoir se pencher au vent)
  const palmiers = [];
  [[8.4, 4.6, 3.6], [8.2, 1.0, 4.4], [2.4, -18, 4.0], [-4, -16, 4.2], [-12, 3.4, 3.8], [-17, 2.6, 4.4], [-21, -4, 4.6], [5.4, -17, 4.2], [3.2, -22, 4.8], [7.4, -20, 3.6]].forEach(([x, z, h], i) => {
    const g = group(root, x, 0, z); const m = mesh(fusion(partsPalmier(0, 0, h, prng(30 + i))), matVC({ roughness: .8 }), 0, 0, 0, g);
    m.castShadow = true; palmiers.push({ g, h, i }); });
  // ---- arc-en-ciel (un seul plan, au-dessus de la mer)
  const arcT = canvasTex(1024, 512, (g, w, h) => { const cols = ['#ff5a4e', '#ff9d3a', '#ffe14d', '#5fd36b', '#47a7ff', '#7b6cff'];
    cols.forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = .75; g.lineWidth = 22; g.beginPath(); g.arc(w / 2, h, h * .94 - i * 21, Math.PI, TAU); g.stroke(); }); });
  const arc = new THREE.Mesh(new THREE.PlaneGeometry(90, 45), new THREE.MeshBasicMaterial({ map: arcT, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  arc.position.set(34, -2, -110); arc.rotation.y = -.25; root.add(arc);
  return { root, ciel, mer, soleil, lave, fumee, palmiers, arc, terre, route: { z: RZ, y: .035 } };
}

// =========================================================================== CYCLONE
/** Cyclone stylisé : spirale nuageuse (tourne dans le sens horaire vu du dessus, comme dans l'hémisphère sud), bancs de nuages
 *  sombres et pluie. Retour : { root, spirale, nuages[], pluie, poser(t, k, pos, echelle), pleuvoir(t, k) } */
export function cyclone(scene, o = {}) {
  const root = group(scene); const R = prng(o.seed ?? 7);
  const spT = canvasTex(512, 512, (g, w) => { const c = w / 2; g.translate(c, c);
    const gr = g.createRadialGradient(0, 0, 10, 0, 0, c); gr.addColorStop(0, 'rgba(235,240,248,.0)'); gr.addColorStop(.1, 'rgba(235,240,248,.95)'); gr.addColorStop(.6, 'rgba(205,215,228,.75)'); gr.addColorStop(1, 'rgba(205,215,228,0)');
    for (let b = 0; b < 4; b++) { g.save(); g.rotate(b * TAU / 4); g.beginPath();
      for (let i = 0; i <= 60; i++) { const u = i / 60; const a = u * 4.2; const r = 26 + u * 215; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      for (let i = 60; i >= 0; i--) { const u = i / 60; const a = u * 4.2 + .55 - u * .25; const r = 22 + u * 170; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fillStyle = gr; g.fill(); g.restore(); }
    g.fillStyle = 'rgba(225,232,242,.9)'; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.arc(0, 0, 20, 0, TAU, true); g.fill(); });
  const spirale = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: spT, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0, color: 0xdfe6f0 }));
  spirale.renderOrder = 2; root.add(spirale);
  // nuages sombres (6 bancs fusionnés : 1 maillage chacun)
  const nm = mat(0x8a95a6, { roughness: 1, transparent: true, opacity: 0 });
  const nuages = []; for (let i = 0; i < 7; i++) { const parts = []; for (let k = 0; k < 4; k++) parts.push({ geo: ico(1.5 + R() * 1.2, 0), couleur: 0xffffff, pos: [(k - 1.5) * 2.1, R() * .6, R() * 1.2], ech: [1.2, .5, 1.1] });
    const m = mesh(fusion(parts), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, transparent: true, opacity: 0, color: 0xa3adbb }), 0, 0, 0, root); m.castShadow = false;
    nuages.push({ m, a: i / 7 * TAU + R() * .4, r: .42 + R() * .25, y: R() }); }
  void nm;
  // pluie : 2 couches de traits qui défilent (déterministe : modulo du temps)
  const H = 22; const pts = []; for (let i = 0; i < 700; i++) { const x = -26 + R() * 56, y = R() * H, z = -30 + R() * 44; pts.push(x, y, z, x - .35, y - 1.3, z); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const pm = new THREE.LineBasicMaterial({ color: 0xdbe7f6, transparent: true, opacity: 0, depthWrite: false });
  const pluie = group(root); const couches = [0, 1].map(k => { const l = new THREE.LineSegments(pg, pm); l.position.y = k * H; pluie.add(l); return l; });
  /** Pose le cyclone : k (0..1) visibilité, pos (Vector3), ech : diamètre (m). */
  const poser = (t, k, pos, ech) => { spirale.visible = k > .005; spirale.position.copy(pos); spirale.scale.set(ech, ech, 1);
    spirale.rotation.set(-.35, 0, 0); spirale.rotateZ(-t * .9); spirale.material.opacity = k * .95;
    nuages.forEach((n, i) => { const a = n.a - t * .55; n.m.visible = k > .005; n.m.material.opacity = clamp(k * 1.1) * .95;
      n.m.position.set(pos.x + Math.cos(a) * ech * n.r, pos.y - 3 + n.y * 2 - Math.sin(a) * ech * .12, pos.z + Math.sin(a) * ech * n.r * .55); n.m.rotation.y = -a; n.m.scale.setScalar(.8 + ech / 40); }); };
  const pleuvoir = (t, k) => { pluie.visible = k > .005; pm.opacity = k * .55; pluie.position.y = -((t * 26) % H); pluie.rotation.z = -.12 * k; };
  return { root, spirale, nuages, pluie, poser, pleuvoir };
}

// =========================================================================== ÉOLIENNE RABATTABLE
/** Éolienne anticyclonique bipale (rabattable au sol avant un cyclone). Le mât pivote sur une charnière au pied et se couche vers -x
 *  sur un berceau. o: { h=9, pale=3.4 } Retour : { root, mat (groupe pivot), rotor, rabattre(k) 0 debout → 1 couchée, tourner(a), nacelle } */
export function eolienneRabattable(o = {}) {
  const h = o.h ?? 9, L = o.pale ?? 3.4; const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); root.rotation.y = o.ry ?? 0;
  const blanc = mat(0xf2f6fa, { roughness: .55 }), beton = mat(NATURE.beton), acierM = mat(PAL.metal, { metalness: .4, roughness: .5 });
  // socle + charnière
  mesh(box(1.6, .5, 1.6), beton, 0, .25, 0, root);
  mesh(cyl(.16, .16, .9, 10), acierM, 0, .62, 0, root).rotation.x = Math.PI / 2;
  // mât (pivot à y=.62)
  const mt = group(root, 0, .62, 0);
  mesh(cyl(.15, .26, h - .6, 9), blanc, 0, (h - .6) / 2, 0, mt);
  mesh(box(.3, .3, .5), blanc, 0, .05, 0, mt); // pied articulé
  mesh(cyl(.27, .27, .12, 9), mat(PAL.accent), 0, 1.4, 0, mt); // bague de repère (jaune)
  // nacelle + rotor bipale (face +z)
  const nac = group(mt, 0, h - .55, 0);
  mesh(box(.56, .5, 1.25), blanc, 0, .1, .1, nac); mesh(box(.5, .08, 1.1), mat(PAL.vif), 0, .37, .1, nac);
  const rotor = group(nac, 0, .1, .82); mesh(cone(.22, .5, 8), mat(PAL.accent), 0, 0, .2, rotor).rotation.x = Math.PI / 2;
  [1, -1].forEach(s => { const b = mesh(box(.32, L, .07), blanc, 0, s * (L / 2 + .15), 0, rotor); b.rotation.y = .2 * s;
    b.geometry = b.geometry.clone(); const ps = b.geometry.attributes.position; for (let k = 0; k < ps.count; k++) if (ps.getY(k) * s > 0) ps.setX(k, ps.getX(k) * .3); ps.needsUpdate = true; b.geometry.computeVertexNormals(); });
  // vérin : cylindre (corps) + tige, entre un ancrage au sol (côté +x) et un point du mât
  const ancre = new THREE.Vector3(2.6, .35, 0), pm = 2.6; // point du mât à 2,6 m de la charnière
  const corps = mesh(cyl(.1, .1, 1, 8), mat(PAL.neutre, { metalness: .4 }), 0, 0, 0, root), tige = mesh(cyl(.05, .05, 1, 6), mat(0xdfe6ee, { metalness: .7, roughness: .3 }), 0, 0, 0, root);
  mesh(box(.5, .4, .7), beton, ancre.x, .2, 0, root);
  // berceau où repose la nacelle couchée (côté -x)
  const bx = -(h - .55 + .62) + .1; const bm = mat(PAL.neutre);
  [-.5, .5].forEach(z => { const p = mesh(box(.12, 1.1, .12), bm, bx, .55, z, root); p.rotation.x = z > 0 ? -.35 : .35; });
  mesh(box(.5, .12, 1.0), bm, bx, 1.02, 0, root);
  const Y = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
  const etirer = (m, a, b, r0) => { _d.subVectors(b, a); const l = _d.length(); m.position.copy(a).addScaledVector(_d, .5); m.quaternion.setFromUnitVectors(Y, _d.normalize()); m.scale.set(1, l, 1); void r0; };
  const rabattre = (k) => { const ang = clamp(k) * (Math.PI / 2 - .055); mt.rotation.z = ang;
    _b.set(-Math.sin(ang) * pm, .62 + Math.cos(ang) * pm, 0); // point d'attache sur le mât
    _a.copy(ancre); const mid = _a.clone().lerp(_b, .55); etirer(corps, _a, mid); etirer(tige, mid.clone().lerp(_a, .08), _b); };
  rabattre(0);
  return { root, mat: mt, rotor, nacelle: nac, h, rabattre, tourner: (a) => { rotor.rotation.z = a; }, sommet: () => nac.localToWorld(new THREE.Vector3(0, .4, 0)) };
}

// =========================================================================== OMBRIÈRE SOLAIRE + BORNE
/** Ombrière photovoltaïque (toit de panneaux sur 4 poteaux) + borne de recharge. o: { w=6, d=3.2, h=2.6 }
 *  Retour : { root, toit (panneauPV : reflet(k)), borne (groupe), ecran (matGlow : userData.set), prise() → Vector3 monde de la prise de la borne,
 *             cable(de, a) : prépare le câble (Vector3 monde), deroule(k) } */
export function ombriere(o = {}) {
  const w = o.w ?? 6, d = o.d ?? 3.2, h = o.h ?? 2.6; const root = group(o.parent, o.x ?? 0, 0, o.z ?? 0); root.rotation.y = o.ry ?? 0;
  const acierM = mat(PAL.metal, { metalness: .4, roughness: .5 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => mesh(box(.14, h + (sz < 0 ? .35 : 0), .14), acierM, sx * (w / 2 - .25), (h + (sz < 0 ? .35 : 0)) / 2, sz * (d / 2 - .25), root));
  [-1, 1].forEach(sx => { const p = mesh(box(.12, .14, d + .2), acierM, sx * (w / 2 - .25), h + .18, 0, root); p.rotation.x = -.11; });
  const toit = panneauPV({ parent: root, y: h + .1, cols: 5, rangs: 2, pw: w / 5, ph: d / 2 + .1, incl: .11, pied: false });
  // marquage au sol de la place
  const sol = mesh(new THREE.PlaneGeometry(w - .4, d - .3), new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#4a5464'; g.fillRect(0, 0, W, H); g.strokeStyle = '#eef3f9'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20);
    g.fillStyle = hex(PAL.accent); g.beginPath(); [[128, 34], [104, 70], [124, 70], [114, 100], [150, 58], [130, 58]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }), roughness: .9 }), 0, .045, 0, root);
  sol.rotation.x = -Math.PI / 2; sol.castShadow = false;
  // borne
  const borne = group(root, o.borne?.[0] ?? (-w / 2 + .55), 0, o.borne?.[1] ?? (d / 2 - .6));
  mesh(box(.42, 1.45, .3), mat(PAL.clair, { roughness: .5 }), 0, .725, 0, borne); mesh(box(.44, .1, .32), mat(PAL.vif), 0, 1.4, 0, borne);
  const ecran = matGlow(COMMUN.vertLed, 0x22303c); mesh(box(.26, .2, .02), ecran, 0, 1.05, .155, borne).castShadow = false;
  mesh(box(.1, .14, .08), mat(COMMUN.sombre), .1, .72, .17, borne).castShadow = false;
  const prise = () => borne.localToWorld(new THREE.Vector3(.1, .72, .2));
  let cab = null; const cm = mat(COMMUN.sombre, { roughness: .6 });
  const cable = (a, b, parent) => { const mid = a.clone().lerp(b, .5); mid.y = Math.min(a.y, b.y) - .25;
    cab = tube([a, a.clone().lerp(mid, .5).setY(a.y - .3), mid, mid.clone().lerp(b, .5).setY(b.y - .15), b], .025, cm, parent || o.parent, 24); cab.castShadow = false; cab.geometry.setDrawRange(0, 0); return cab; };
  const deroule = (k) => { if (!cab) return; const n = cab.geometry.index.count; cab.geometry.setDrawRange(0, Math.floor(clamp(k) * n / 6) * 6); cab.visible = k > .01; };
  return { root, toit, borne, ecran, prise, cable, deroule };
}

// =========================================================================== PROTHÈSE DE MAIN
/** Main bionique fixée à l'avant-bras d'un·e élève (remplace la main de chair ; à appeler une fois dans build).
 *  cote : 'd' | 'g'. Retour : { root, serrer(k), pouce(k), vague(t, k), led(k), prise() → Vector3 monde du creux de la main } */
export function prothese(E, cote = 'd', o = {}) {
  const a = E.arms[cote]; a.hand.visible = false; a.finger.visible = false; a.finger.scale.setScalar(.0001);
  const root = group(a.el, 0, 0, 0); const K = o.echelle ?? 1.12;
  const coque = mat(o.couleur ?? PAL.clair, { roughness: .45 }), carbone = mat(0x26303c, { roughness: .4, metalness: .3 }), artic = mat(PAL.vif, { roughness: .4 });
  // emboîture (manchon) sur l'avant-bras
  mesh(cyl(.06, .052, .17, 8), coque, 0, -.2, 0, root);
  mesh(cyl(.063, .063, .025, 8), mat(PAL.accent), 0, -.135, 0, root).castShadow = false;
  const ledM = matGlow(0x5fd0ff, 0x30404e); mesh(box(.018, .05, .012), ledM, 0, -.22, .058, root).castShadow = false;
  // paume
  const main = group(root, 0, -.29, 0); main.scale.setScalar(K);
  mesh(cyl(.034, .04, .03, 8), artic, 0, 0, 0, main); // poignet
  mesh(box(.085, .085, .034), carbone, 0, -.055, 0, main);
  mesh(box(.07, .06, .006), coque, 0, -.05, .019, main).castShadow = false; // dos de la main
  // 4 doigts (2 phalanges) + pouce
  const doigts = [];
  [-.03, -.01, .01, .03].forEach((x, i) => { const L = [.034, .04, .038, .03][i];
    const p1 = group(main, x, -.098, 0); mesh(box(.017, L, .02), carbone, 0, -L / 2, 0, p1); mesh(sph(.011, 6, 4), artic, 0, 0, 0, p1).castShadow = false;
    const p2 = group(p1, 0, -L, 0); mesh(box(.015, L * .85, .018), coque, 0, -L * .42, 0, p2);
    doigts.push({ p1, p2 }); });
  const pc = group(main, .046, -.04, .0); pc.rotation.z = .5; const pc2 = group(pc, 0, -.035, 0);
  mesh(box(.018, .035, .02), carbone, 0, -.017, 0, pc); mesh(box(.016, .03, .018), coque, 0, -.015, 0, pc2);
  let _pouce = 0;
  const serrer = (k) => { doigts.forEach(d => { d.p1.rotation.x = k * 1.35; d.p2.rotation.x = k * 1.5; }); pc.rotation.set(k * .7 * (1 - _pouce), 0, .5 - k * .4 * (1 - _pouce)); pc2.rotation.x = k * .9 * (1 - _pouce); return P; };
  const P = { root, main, doigts,
    serrer: (k) => serrer(clamp(k)),
    /** pouce levé : doigts repliés, pouce tendu (k 0..1) */
    pouce: (k) => { _pouce = clamp(k); serrer(clamp(k)); _pouce = 0; return P; },
    /** vague de doigts (démonstration de la motricité) */
    vague: (t, k) => { doigts.forEach((d, i) => { const c = k * (.5 + .5 * Math.sin(t * 7 - i * .9)); d.p1.rotation.x = c * 1.3; d.p2.rotation.x = c * 1.4; }); return P; },
    led: (k) => { ledM.userData.set(k); return P; },
    prise: () => main.localToWorld(new THREE.Vector3(0, -.1, -.03)) };
  serrer(0);
  return P;
}

/** Mangue low-poly (≈ 12 cm). */
export function mangue(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0);
  const f = mesh(ico(.055, 1), mat(0xf2a33a, { roughness: .6 }), 0, 0, 0, root); f.scale.set(1, 1.25, .9);
  mesh(ico(.03, 0), mat(0xe0582f, { roughness: .6 }), .03, .02, .02, root).castShadow = false;
  const fe = mesh(box(.045, .004, .02), mat(0x3f8a3f), .015, .075, 0, root); fe.rotation.z = .5; fe.castShadow = false;
  if (o.echelle) root.scale.setScalar(o.echelle);
  return { root };
}

// =========================================================================== BULLE DE DIALOGUE, JAUGE
const FONT = 'Inter, system-ui, sans-serif';
/** Bulle de dialogue avec texte (2 lignes max, séparées par \n). o: { largeur=.9 (m), queue:'g'|'d' } */
export function bulleTexte(scene, texte, o = {}) {
  const lignes = texte.split('\n'); const W = 640, Hc = lignes.length > 1 ? 300 : 210;
  const tex = canvasTex(W, Hc, g => { g.fillStyle = 'rgba(0,0,0,.25)'; rrect(g, 14, 16, W - 24, Hc - 70, 46); g.fill();
    g.fillStyle = hex(PAL.clair); g.strokeStyle = hex(PAL.vif); g.lineWidth = 6; rrect(g, 8, 8, W - 24, Hc - 70, 46); g.fill(); g.stroke();
    const qx = o.queue === 'd' ? W - 150 : 110; g.beginPath(); g.moveTo(qx, Hc - 66); g.lineTo(qx + (o.queue === 'd' ? 50 : -30), Hc - 8); g.lineTo(qx + 60 * (o.queue === 'd' ? -1 : 1) + (o.queue === 'd' ? 50 : 0), Hc - 66); g.closePath(); g.fill();
    g.fillStyle = PAL.css.encre; g.font = `800 64px ${FONT}`; g.textAlign = 'center';
    lignes.forEach((l, i) => { const w = g.measureText(l).width; const sx = Math.min(1, (W - 90) / w); g.save(); g.translate(W / 2 - 8, 92 + i * 80 + (lignes.length > 1 ? 0 : 6)); g.scale(sx, 1); g.fillText(l, 0, 0); g.restore(); }); });
  const L = o.largeur ?? .9, Hh = L * Hc / W; const s = sprite(tex, L, Hh, scene, { order: 12 }); s.material.opacity = 0; s.visible = false;
  const montrer = (t, t0, t1, ancre, camera, p = {}) => { const k = pulse(t, t0, t0 + .25, t1 - .3, t1); s.visible = k > .001; if (!s.visible) return;
    const pp = backOut(sstep(t0, t0 + .35, t)); const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    s.position.copy(ancre).addScaledVector(right, p.dx ?? .3); s.position.y += (p.dy ?? .4) + .03 * prog(t, t0, t1);
    s.scale.set(L * pp, Hh * pp, 1); s.material.opacity = k; };
  return { sprite: s, montrer };
}

/** Jauge de batterie (sprite) : montrer(t, k (visibilité), niveau 0..1, ancre, camera). o: { largeur=.9 } */
export function jauge(scene, o = {}) {
  const tex = canvasTex(320, 160); let dernier = -1;
  const dessiner = (n) => { const q = Math.round(n * 40) / 40; if (q === dernier) return; dernier = q; const g = tex.userData.ctx; g.clearRect(0, 0, 320, 160);
    g.fillStyle = 'rgba(0,0,0,.25)'; rrect(g, 14, 22, 270, 120, 22); g.fill();
    g.fillStyle = hex(PAL.nuit); rrect(g, 8, 14, 270, 120, 22); g.fill(); g.strokeStyle = hex(PAL.clair); g.lineWidth = 8; rrect(g, 12, 18, 262, 112, 18); g.stroke();
    g.fillStyle = hex(PAL.clair); rrect(g, 280, 52, 26, 44, 8); g.fill();
    g.fillStyle = q > .99 ? '#25b46a' : '#3dd68c'; rrect(g, 26, 32, 234 * q, 84, 10); g.fill();
    g.fillStyle = hex(PAL.accent); g.beginPath(); [[150, 30], [118, 80], [142, 80], [128, 120], [172, 66], [148, 66]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    tex.needsUpdate = true; };
  dessiner(0);
  const L = o.largeur ?? .9; const s = sprite(tex, L, L / 2, scene, { order: 12 }); s.visible = false;
  const montrer = (t, k, niveau, ancre, camera, p = {}) => { s.visible = k > .001; if (!s.visible) return; dessiner(clamp(niveau));
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion); s.position.copy(ancre).addScaledVector(right, p.dx ?? 0); s.position.y += p.dy ?? .3;
    s.material.opacity = k; const e = backOut(clamp(k)); s.scale.set(L * e, L / 2 * e, 1); };
  return { sprite: s, montrer };
}
