// kit/extra/s123_blueprint.js — props « blueprint » des scènes S1, S2, S3 (film SI).
// Vues éclatées (smartphone, vélo), traits d'axe en pointillés, cotes, flux animés (énergie / information),
// socle holographique, équerre (pièce conçue en S3), écrans dessinés (simulation, courbes avant/après).
// Rien n'est animé tout seul : la scène appelle les fonctions dans update(t). Aucune allocation de géométrie après build.
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import { TAU, clamp, lerp, sstep, easeOut, mat, matBasic, mesh, box, cyl, sph, group, canvasTex, rrect, sprite, glow, noShadow } from '../core.js';
import { velo, ecranAppli } from '../props.js';

const FONT = 'Inter, system-ui, sans-serif';
const place = (g, o) => { if (o.parent) o.parent.add(g); g.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); g.rotation.y = o.ry ?? 0; if (o.echelle) g.scale.setScalar(o.echelle); return g; };

// =========================================================================== ÉCLATÉ GÉNÉRIQUE
/** Enregistre une pièce éclatable : position de repos p0 + vecteur d'éclatement ex (repère du parent). */
export function piece(obj, ex, ey, ez) { obj.userData.p0 = obj.position.clone(); obj.userData.ex = new THREE.Vector3(ex, ey, ez); return obj; }
/** Pose les pièces à l'éclatement k (0 = assemblé, 1 = éclaté). */
export const eclaterPieces = (pieces, k) => pieces.forEach(p => p.position.copy(p.userData.p0).addScaledVector(p.userData.ex, k));

/** Traits d'axe en pointillés (dessin technique) : de la position de repos de chaque pièce à sa position courante.
 *  pieces : objets ayant userData.p0, tous enfants de `root`. Retour : { ligne, maj(k opacité) } — appeler maj APRÈS l'éclatement. */
export function traitsAxe(root, pieces, o = {}) {
  const n = pieces.length; const pos = new Float32Array(n * 6), dist = new Float32Array(n * 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('lineDistance', new THREE.BufferAttribute(dist, 1));
  const m = new THREE.LineDashedMaterial({ color: o.couleur ?? PAL.trait, dashSize: o.tiret ?? .025, gapSize: o.vide ?? .018, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const ligne = new THREE.LineSegments(geo, m); ligne.frustumCulled = false; ligne.renderOrder = 3; root.add(ligne);
  const ext = o.prolonge ?? .04;
  const maj = (k) => { m.opacity = clamp(k) * (o.opacite ?? .9); ligne.visible = k > .001; if (!ligne.visible) return;
    pieces.forEach((p, i) => { const a = p.userData.p0, b = p.position; const d = b.clone().sub(a); const L = d.length(); const u = L > 1e-5 ? d.multiplyScalar(1 / L) : d;
      pos.set([a.x - u.x * ext, a.y - u.y * ext, a.z - u.z * ext, b.x + u.x * ext, b.y + u.y * ext, b.z + u.z * ext], i * 6); dist[i * 2] = 0; dist[i * 2 + 1] = L + 2 * ext; });
    geo.attributes.position.needsUpdate = true; geo.attributes.lineDistance.needsUpdate = true; };
  maj(0); return { ligne, maj };
}

// =========================================================================== COTE (dimension)
/** Étiquette texte en sprite (pilule). Retour : sprite (opacité via material.opacity). h = hauteur en unités du parent. */
export function texteSprite(parent, texte, o = {}) {
  const fs = 64; const c = document.createElement('canvas').getContext('2d'); c.font = `800 ${fs}px ${FONT}`; const w = Math.ceil(c.measureText(texte).width) + 56;
  const tex = canvasTex(w, 96, g => { g.font = `800 ${fs}px ${FONT}`;
    g.fillStyle = o.fond ?? hex(PAL.accent); rrect(g, 2, 4, w - 4, 88, 44); g.fill();
    g.fillStyle = o.encre ?? PAL.css.encre; g.textBaseline = 'middle'; g.fillText(texte, 28, 50); });
  const h = o.h ?? .07; const s = sprite(tex, h * w / 96, h, parent, { order: 14 }); s.material.opacity = 0; return s;
}
/** Cote de dessin technique entre a et b (Vector3 locaux au parent) : trait, flèches, traits de rappel, valeur.
 *  o: { normale: Vector3 (côté du texte et des rappels), decal=.06, h (hauteur du texte), couleur }
 *  Retour : { root, txt, voir(k) } — le trait se déploie depuis le centre, puis la valeur apparaît. */
export function cote(parent, a, b, texte, o = {}) {
  const dir = b.clone().sub(a); const L = dir.length(); dir.normalize();
  let nrm = (o.normale ?? new THREE.Vector3(0, 1, 0)).clone(); nrm.sub(dir.clone().multiplyScalar(nrm.dot(dir))).normalize();
  const dec = o.decal ?? .06; const mid = a.clone().add(b).multiplyScalar(.5).addScaledVector(nrm, dec);
  const root = group(parent); root.position.copy(mid);
  const z = new THREE.Vector3().crossVectors(dir, nrm); root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, nrm, z));
  const fl = Math.min(.03, L * .12), ty = fl * .45;
  const P = [-L / 2, 0, 0, L / 2, 0, 0, // trait
    -L / 2, 0, 0, -L / 2 + fl, ty, 0, -L / 2, 0, 0, -L / 2 + fl, -ty, 0, L / 2, 0, 0, L / 2 - fl, ty, 0, L / 2, 0, 0, L / 2 - fl, -ty, 0, // flèches
    -L / 2, -dec, 0, -L / 2, fl * .6, 0, L / 2, -dec, 0, L / 2, fl * .6, 0]; // rappels
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.LineBasicMaterial({ color: o.couleur ?? PAL.accentClair, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const trait = new THREE.LineSegments(geo, m); trait.renderOrder = 4; root.add(trait);
  const txt = texteSprite(parent, texte, { h: o.h ?? Math.max(.05, L * .1) }); txt.position.copy(mid).addScaledVector(nrm, (o.h ?? Math.max(.05, L * .1)) * .75);
  const voir = (k) => { k = clamp(k); root.visible = k > .001; m.opacity = sstep(0, .25, k); root.scale.set(Math.max(.001, easeOut(k / .7)), 1, 1);
    txt.visible = k > .55; txt.material.opacity = sstep(.55, 1, k); };
  voir(0); return { root, txt, voir };
}

// =========================================================================== SMARTPHONE ÉCLATABLE
/** Smartphone en couches (debout, écran vers +z, ≈ 7,5 × 15,5 cm) : verre, écran, châssis, carte, batterie, coque, caméra.
 *  Retour : { root, pieces[], eclater(k), allumer(k) } */
export function smartphoneEclate(o = {}) {
  const root = place(new THREE.Group(), o); const W = .075, H = .155; const P = [];
  const add = (m, ex, ey, ez) => { P.push(piece(m, ex, ey, ez)); return m; };
  // coque arrière + bloc caméra
  add(mesh(box(W, H, .004), mat(o.couleur ?? PAL.neutre, { metalness: .35, roughness: .4 }), 0, 0, -.0045, root), 0, 0, -.11);
  const cam = add(group(root, .02, .055, -.0075), .0, .015, -.16);
  mesh(box(.03, .03, .004), mat(COMMUN.sombre, { roughness: .3 }), 0, 0, 0, cam);
  [[-.007, .007], [.007, -.007]].forEach(([x, y]) => mesh(cyl(.0055, .0055, .006, 10), mat(0x16202c, { roughness: .15, metalness: .5 }), x, y, -.002, cam).rotation.x = Math.PI / 2);
  // batterie
  const bat = add(mesh(box(W * .78, H * .52, .004), mat(PAL.accent, { roughness: .5 }), 0, -.025, -.0015, root), 0, -.0, -.06);
  mesh(box(W * .5, H * .08, .0045), mat(PAL.accentClair), 0, H * .12, 0, bat).castShadow = false;
  // carte mère + puces
  const pcb = add(mesh(box(W * .86, H * .3, .002), mat(COMMUN.pcb), 0, .045, .0005, root), 0, .0, -.015);
  [[-.015, .005, .016], [.017, -.006, .012], [.02, .012, .008]].forEach(([x, y, s]) => mesh(box(s, s, .003), mat(0x1a1f26), x, y, .002, pcb).castShadow = false);
  mesh(box(.012, .012, .0032), mat(COMMUN.laiton, { metalness: .6 }), -.022, -.014, .002, pcb).castShadow = false;
  // châssis (cadre)
  const fr = add(group(root, 0, 0, .001), 0, 0, .035); const frm = mat(PAL.trait, { metalness: .4, roughness: .35 });
  [[0, H / 2 - .002, W, .004], [0, -H / 2 + .002, W, .004]].forEach(([x, y, w, h]) => mesh(box(w, h, .007), frm, x, y, 0, fr));
  [-1, 1].forEach(s => mesh(box(.004, H, .007), frm, s * (W / 2 - .002), 0, 0, fr));
  // écran (dalle) : appli dessinée
  const tex = canvasTex(240, 500, (g, w, h) => ecranAppli(g, w, h, 0, { actif: 1, k: 1 }));
  const em = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); const ec = add(group(root, 0, 0, .0045), 0, 0, .075);
  mesh(box(W * .97, H * .97, .0015), mat(0x0b1424), 0, 0, -.001, ec).castShadow = false;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W * .92, H * .94), em); scr.position.z = .0003; ec.add(scr);
  // verre
  const verre = add(mesh(box(W, H, .0012), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: .28, roughness: .05, metalness: .2, depthWrite: false }), 0, 0, .006, root), 0, 0, .12);
  verre.castShadow = false;
  const allumer = (k) => { em.color.setScalar(lerp(.18, 1, clamp(k))); };
  allumer(0);
  return { root, pieces: P, eclater: (k) => eclaterPieces(P, k), allumer, ecran: scr };
}

// =========================================================================== VÉLO ÉCLATABLE
/** Vélo électrique du kit, rendu éclatable (roues vers l'extérieur, batterie et moteur vers +z, selle et guidon vers le haut). */
export function veloEclate(o = {}) {
  const v = velo(o); const P = [];
  v.roues.forEach((r, i) => P.push(piece(r, i ? .4 : -.4, 0, 0)));
  P.push(piece(v.batterie, .05, .06, .42)); P.push(piece(v.moteur, 0, -.08, .36));
  const connus = new Set([...v.roues, v.batterie, v.moteur, ...v.cadre]);
  v.root.children.forEach(c => { if (connus.has(c)) return; if (c.position.x < 0) P.push(piece(c, -.06, .3, 0)); else P.push(piece(c, .14, .26, 0)); });
  return { ...v, pieces: P, eclater: (k) => eclaterPieces(P, k) };
}

// =========================================================================== FLUX (énergie / information)
/** Texture d'impulsions lumineuses (comètes) qui défilent le long d'un tube : tex.offset.x = -t * vitesse. */
export function fluxTex(couleur) {
  const c = new THREE.Color(couleur); const r = Math.round(c.r * 255), g0 = Math.round(c.g * 255), b = Math.round(c.b * 255);
  const t = canvasTex(256, 8, (g, w, h) => { g.fillStyle = `rgba(${r},${g0},${b},.28)`; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, `rgba(${r},${g0},${b},.28)`); gr.addColorStop(.55, `rgba(${r},${g0},${b},.85)`); gr.addColorStop(.62, 'rgba(255,255,255,1)'); gr.addColorStop(.66, `rgba(${r},${g0},${b},.3)`); gr.addColorStop(1, `rgba(${r},${g0},${b},.28)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  t.wrapS = THREE.RepeatWrapping; return t;
}
/** Matériau de flux partagé (une texture par couleur). */
export const fluxMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, fog: false });
/** Tube de flux le long de points (repère du parent). rep : nombre d'impulsions par mètre (local). */
export function flux(parent, pts, r, material, seg = 24) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(c, seg, r, 5, false); const L = c.getLength(); const n = Math.max(1, Math.round(L / .22));
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n); // n impulsions le long du tube
  const m = new THREE.Mesh(geo, material); m.castShadow = false; m.renderOrder = 2; parent.add(m); m.userData.courbe = c; return m;
}

// =========================================================================== SOCLE HOLOGRAPHIQUE
/** Petit socle rond avec anneau lumineux et cône de lumière (objets qui flottent). Retour : { root, allumer(k) } */
export function socleHolo(o = {}) {
  const root = place(new THREE.Group(), o); const r = o.r ?? .42;
  mesh(cyl(r, r * 1.08, .08, 28), mat(PAL.meubleFonce, { flatShading: false, roughness: .6 }), 0, .04, 0, root);
  const am = new THREE.MeshBasicMaterial({ color: PAL.accent, toneMapped: false });
  const anneau = mesh(new THREE.TorusGeometry(r * .86, .012, 6, 40), am, 0, .082, 0, root); anneau.rotation.x = -Math.PI / 2; anneau.castShadow = false;
  const conT = canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const cm = new THREE.MeshBasicMaterial({ map: conT, color: PAL.ecranTrait, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const hC = o.hCone ?? .9; const cone = mesh(cyl(r * 1.05, r * .8, hC, 24, true), cm, 0, .08 + hC / 2, 0, root); cone.castShadow = false; cone.receiveShadow = false;
  const allumer = (k) => { k = clamp(k); cm.opacity = k * .3; cone.visible = k > .001; am.color.setHex(PAL.meubleFonce).lerp(new THREE.Color(PAL.accent), k); };
  allumer(0); return { root, allumer };
}
/** Anneau de balayage (scan) horizontal : root.position.y à piloter, voir(k). */
export function anneauScan(parent, r, couleur = PAL.accentClair) {
  const m = new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  const a = new THREE.Mesh(new THREE.TorusGeometry(r, .01, 4, 40), m); a.rotation.x = -Math.PI / 2; parent.add(a);
  return { root: a, voir: (k) => { m.opacity = clamp(k); a.visible = k > .001; } };
}

// =========================================================================== ÉQUERRE (pièce conçue en S3)
/** Équerre de fixation (L + nervure optionnelle). Origine au sol, au centre de la semelle. ≈ 18 × 12 × 12 cm.
 *  o: { holo: style hologramme (transparent + arêtes), couleur, nervure: false|true, trous: true }
 *  Retour : { root, semelle, aile, nervure, aretes[], teinte(couleur), nervureK(k) } */
export function equerre(o = {}) {
  const root = place(new THREE.Group(), o); const holo = !!o.holo; const W = .18, D = .12, E = .022, Hh = .12;
  const m = holo ? new THREE.MeshStandardMaterial({ color: PAL.vif, emissive: PAL.vif, emissiveIntensity: .45, transparent: true, opacity: .55, roughness: .4, depthWrite: false, flatShading: true })
    : mat(o.couleur ?? PAL.accent, { roughness: .55 });
  const semelle = mesh(box(W, E, D), m, 0, E / 2, 0, root);
  const aile = group(root, 0, E, -D / 2 + E / 2); mesh(box(W, Hh, E), m, 0, Hh / 2, 0, aile); // l'aile pivote autour de son pied (casse)
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(D - E - .006, 0); sh.lineTo(0, Hh - .006); sh.closePath();
  const ng = new THREE.ExtrudeGeometry(sh, { depth: E * .9, bevelEnabled: false }); ng.translate(0, 0, -E * .45); ng.rotateY(-Math.PI / 2);
  const nervure = group(root, 0, E, -D / 2 + E); const nm = mesh(ng, m, 0, 0, 0, nervure); // triangle : pied contre l'aile, vers +z
  // trous (pastilles sombres)
  const tm = mat(holo ? PAL.nuit : 0x6a5210); if (o.trous !== false) [-1, 1].forEach(s => { mesh(cyl(.014, .014, .003, 10), tm, s * .055, E + .001, .02, root).castShadow = false; mesh(cyl(.014, .014, .003, 10), tm, s * .055, Hh * .62, E / 2 + .001, aile).rotation.x = Math.PI / 2; });
  const aretes = [];
  if (holo) { const lm = new THREE.LineBasicMaterial({ color: PAL.accent, transparent: true, opacity: .95, fog: false });
    [semelle, aile.children[0], nm].forEach(x => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(x.geometry, 20), lm); x.add(l); aretes.push(l); }); }
  noShadow(root); if (!holo) [semelle, aile.children[0], nm].forEach(x => { x.castShadow = true; });
  const nervureK = (k) => { nervure.visible = k > .001; nervure.scale.set(1, Math.max(.001, k), Math.max(.001, k)); };
  nervureK(o.nervure ? 1 : 0);
  return { root, semelle, aile, nervure, aretes, mat: m, teinte: (c) => m.color.set(c), nervureK };
}

// =========================================================================== ÉCRANS DESSINÉS
/** Écran « simulation » : quadrillage, pièce en carte de couleurs, courbe effort → déformation, ligne limite, verdict.
 *  o: { courbe: 0..1 (tracé), version: 1 (trop souple : dépasse) | 2 (renforcée : sous la limite), verdict: 0..1, fantome: 0..1 (ancienne courbe en fond) } */
export function ecranSimu(g, w, h, t, o = {}) {
  const sx = w / 1024, sy = h / 640; g.save(); g.scale(sx, sy);
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, 1024, 640);
  g.fillStyle = rgba(PAL.vif, .28); g.fillRect(0, 0, 1024, 64);
  g.fillStyle = hex(PAL.clair); g.font = `800 40px ${FONT}`; g.fillText('SIMULATION', 32, 46);
  // carte de couleurs de la pièce (équerre de profil)
  const v2 = (o.version ?? 1) === 2; const cx = 60, cy = 120;
  const gr = g.createLinearGradient(cx, cy + 380, cx + 240, cy);
  gr.addColorStop(0, '#3b82f6'); gr.addColorStop(.45, '#4ad991'); gr.addColorStop(.75, v2 ? '#ffc21a' : '#ff8f2b'); gr.addColorStop(1, v2 ? '#ffd45a' : '#ff3b30');
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 46, cy); g.lineTo(cx + 46, cy + 334); g.lineTo(cx + 260, cy + 334); g.lineTo(cx + 260, cy + 380); g.lineTo(cx, cy + 380); g.closePath(); g.fill();
  if (v2) { g.beginPath(); g.moveTo(cx + 46, cy + 150); g.lineTo(cx + 46, cy + 334); g.lineTo(cx + 230, cy + 334); g.closePath(); g.fillStyle = 'rgba(74,217,145,.85)'; g.fill(); }
  g.strokeStyle = hex(PAL.clair); g.lineWidth = 3; g.stroke();
  // axes
  const X0 = 400, Y0 = 560, X1 = 990, Y1 = 110; g.strokeStyle = hex(PAL.trait); g.lineWidth = 4; g.beginPath(); g.moveTo(X0, Y1); g.lineTo(X0, Y0); g.lineTo(X1, Y0); g.stroke();
  g.strokeStyle = rgba(PAL.trait, .18); g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(X0, Y0 - i * 75); g.lineTo(X1, Y0 - i * 75); g.stroke(); }
  // limite
  const YL = 230; g.strokeStyle = '#ff6b6b'; g.lineWidth = 5; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(X0, YL); g.lineTo(X1, YL); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#ff8f8f'; g.font = `800 36px ${FONT}`; g.fillText('limite', X1 - 112, YL - 16);
  const courbe = (ver, k, col, lw) => { const N = 60; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= N * k; i++) { const u = i / N; const y = ver === 2 ? Y0 - 300 * (1 - Math.exp(-u * 2.6)) : Y0 - 470 * Math.pow(u, 1.25); const x = X0 + u * (X1 - X0 - 20); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
  if ((o.fantome ?? 0) > 0) courbe(1, 1, `rgba(255,143,43,${.35 * o.fantome})`, 6);
  const k = clamp(o.courbe ?? 0); if (k > 0) courbe(v2 ? 2 : 1, k, v2 ? '#4ad991' : '#ff8f2b', 9);
  // verdict
  const vd = clamp(o.verdict ?? 0); if (vd > 0) { g.globalAlpha = vd; const ok = v2; g.fillStyle = ok ? '#25b46a' : '#e8590c'; rrect(g, 640, 300, 320, 110, 55); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    if (ok) { g.moveTo(682, 356); g.lineTo(706, 382); g.lineTo(748, 330); } else { g.moveTo(684, 332); g.lineTo(732, 380); g.moveTo(732, 332); g.lineTo(684, 380); } g.stroke();
    g.fillStyle = '#fff'; g.font = `900 56px ${FONT}`; g.fillText(ok ? 'OK' : 'NON', 780, 376); g.globalAlpha = 1; }
  g.restore();
}
/** Écran « mesure » du drone : inclinaison avant (oscille, orange) et après (plate, verte). o: { avant: 0..1, apres: 0..1 } */
export function ecranCourbes(g, w, h, t, o = {}) {
  const sx = w / 640, sy = h / 400; g.save(); g.scale(sx, sy);
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, 640, 400);
  g.fillStyle = rgba(PAL.vif, .25); g.fillRect(0, 0, 640, 40);
  g.fillStyle = hex(PAL.clair); g.font = `800 26px ${FONT}`; g.fillText('MESURE', 18, 30);
  g.strokeStyle = rgba(PAL.trait, .3); g.lineWidth = 2; g.beginPath(); g.moveTo(40, 220); g.lineTo(620, 220); g.stroke();
  const trace = (k, f, col, lw) => { if (k <= 0) return; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 120 * k; i++) { const x = 40 + i / 120 * 580; const y = 220 + f(i / 120); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
  trace(clamp(o.avant ?? 0), u => Math.sin(u * 38) * 95 * (.7 + .3 * Math.sin(u * 7)), '#ff8f2b', 6);
  trace(clamp(o.apres ?? 0), u => Math.sin(u * 30) * 9 * Math.exp(-u * 2), '#4ad991', 9);
  g.font = `900 40px ${FONT}`;
  if ((o.avant ?? 0) > .3) { g.fillStyle = '#ff8f2b'; g.fillText('avant', 40, 92); }
  if ((o.apres ?? 0) > .3) { g.fillStyle = '#4ad991'; g.fillText('après', 470, 372); }
  g.restore();
}
/** Écran dessiné générique (moniteur sur pied, face +z). o: { w=1.1, h=.69, hauteur=1.25 (centre), pied=true, tex: [1024, 640] }
 *  Retour : { root, tex, draw(fn, t, opts, cle) : redessine seulement si `cle` change (déterministe), point(u,v,dz) } */
export function moniteur(o = {}) {
  const root = place(new THREE.Group(), o); const w = o.w ?? 1.1, h = o.h ?? .69, cy = o.hauteur ?? 1.25; const [tw, th] = o.tex ?? [1024, 640];
  const cadre = mat(0x1f2c3f, { roughness: .5 });
  mesh(box(w + .06, h + .06, .05), cadre, 0, cy, -.03, root);
  const tex = canvasTex(tw, th); const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, cy, .0); root.add(scr);
  if (o.pied !== false) { mesh(box(.06, cy - h / 2, .06), mat(PAL.neutre, { metalness: .3 }), 0, (cy - h / 2) / 2, -.06, root); mesh(box(.5, .03, .36), mat(PAL.neutre, { metalness: .3 }), 0, .015, -.04, root); }
  let cle = null;
  const draw = (fn, t, opts, k) => { if (k !== undefined && k === cle) return; cle = k; fn(tex.userData.ctx, tw, th, t, opts || {}); tex.needsUpdate = true; };
  const point = (u, v, dz = .12) => root.localToWorld(new THREE.Vector3(u * w / 2, cy + v * h / 2, dz));
  return { root, tex, draw, point, ecran: scr };
}
