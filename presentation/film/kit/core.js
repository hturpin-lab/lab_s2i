// kit/core.js — socle : rendu, caméra, éclairage, easing, PRNG seedé, fabriques de maillages/textures.
// RÈGLE D'OR : tout est fonction du temps t. Pas de Math.random(), pas de Date/performance dans les scènes.
import * as THREE from 'three';
import { PAL } from './palette.js';

export { THREE };
export const W = 1920, H = 1080, TAU = Math.PI * 2;

// ---------------------------------------------------------------- easing / maths
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
/** 0→1 lissé entre a et b (smoothstep). */
export const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** Variante plus douce d'un u déjà dans [0,1]. */
export const smoother = (u) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };
/** Fenêtre : monte de a à b, tient, redescend de c à d. */
export const pulse = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t));
/** Dépassement élastique léger (apparitions « pop »). u dans [0,1]. */
export const backOut = (u, s = 1.7) => { u = clamp(u) - 1; return u * u * ((s + 1) * u + s) + 1; };
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = (u) => Math.pow(clamp(u), 3);
export const easeInOut = (u) => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
/** Progression 0→1 linéaire de t entre t0 et t1. */
export const prog = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
/** Apparition « pop » : 0 avant t0, rebond jusqu'à 1 en d secondes. */
export const pop = (t, t0, d = .45) => backOut(prog(t, t0, t0 + d));
/** Rebond amorti (objet qui tombe et se pose) : 1 → 0. */
export const bounce = (u) => { u = clamp(u); return Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u) * (1 - u); };
/** Interpolation dans une liste de clés [[t, v], ...] (v nombre), lissée. */
export function keys(t, ks, ease = sstep) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], ease(ks[i - 1][0], ks[i][0], t));
  return ks[ks.length - 1][1];
}

/** PRNG déterministe (mulberry32). const R = prng(42); R() → [0,1[ */
export function prng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Bruit déterministe lisse 1D (pour petits flottements) : valeur dans [-1,1]. */
export const wobble = (t, seed = 0) => (Math.sin(t * 1.7 + seed * 12.9) + Math.sin(t * 2.9 + seed * 4.1) * .5 + Math.sin(t * 0.7 + seed * 7.7) * .5) / 2;

// ---------------------------------------------------------------- vecteurs
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const vlerp = (a, b, u) => a.clone().lerp(b, u);
/** Point local (x,y,z) d'un objet → coordonnées monde (met à jour la matrice de l'objet). */
export const toW = (obj, x = 0, y = 0, z = 0) => { obj.updateWorldMatrix(true, false); return new THREE.Vector3(x, y, z).applyMatrix4(obj.matrixWorld); };

// ---------------------------------------------------------------- matériaux / maillages
/** Matériau standard low-poly à facettes. mat(0xff0000, {metalness:.3}) */
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.82, metalness: 0, ...o });
/** Matériau non éclairé (écrans, lueurs). */
export const matBasic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
/** Matériau émissif pilotable (LED, fenêtres) : m.userData.set(k, couleur?) règle l'intensité. */
export function matGlow(color, off = 0x26303a) {
  const m = new THREE.MeshStandardMaterial({ color: off, emissive: color, emissiveIntensity: 0, roughness: .4, flatShading: true });
  const cOff = new THREE.Color(off), cOn = new THREE.Color(color);
  m.userData.set = (k, c) => { if (c !== undefined) { cOn.set(c); m.emissive.set(c); } m.emissiveIntensity = k * 1.6; m.color.copy(cOff).lerp(cOn, clamp(k)); };
  return m;
}
/** Maillage positionné, ombres activées, ajouté à parent. */
export function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
/** Raccourcis de géométrie. */
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, n = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const sph = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
/** Désactive les ombres portées d'un objet et de ses enfants (petits détails : gain de perf). */
export const noShadow = (o) => { o.traverse(c => { c.castShadow = false; }); return o; };

/** Texture dessinée au canvas 2D. tex.userData.ctx / .canvas pour la redessiner (puis tex.needsUpdate = true). */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (draw) draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { canvas: c, ctx: g }; return t;
}
/** Rectangle arrondi (chemin canvas 2D). */
export function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/** Sprite toujours face caméra (bulles, lueurs, pastilles). opts: {additive, depthTest, order} */
export function sprite(tex, sx, sy, parent, o = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: !!o.depthTest, depthWrite: false, fog: false,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: o.opacity ?? 1 }));
  s.scale.set(sx, sy, 1); s.renderOrder = o.order ?? 10; s.userData.base = [sx, sy]; if (parent) parent.add(s); return s;
}
let _glow = null;
/** Texture de halo radial blanc (à teinter via material.color). */
export function glowTex() {
  return _glow || (_glow = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }));
}
/** Halo lumineux additif. h.material.opacity et h.scale pilotent l'intensité. */
export const glow = (color, size, parent) => { const s = sprite(glowTex(), size, size, parent, { additive: true }); s.material.color.set(color); s.material.opacity = 0; return s; };

/** Tube le long de points (câbles, flux). pts : tableau de Vector3 ou [x,y,z]. */
export function tube(pts, r, material, parent, seg = 12) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)));
  const m = mesh(new THREE.TubeGeometry(c, seg, r, 5), material, 0, 0, 0, parent); m.userData.curve = c; return m;
}

/** Attend les polices utilisées dans les canvas (sinon 1re image avec police de repli). */
export async function fontsReady() {
  const f = ['800 60px Inter', '700 46px Inter', '600 30px Inter', 'italic 500 26px Inter', '500 20px Inter', '900 60px Inter'];
  try { await Promise.all(f.map(x => document.fonts.load(x))); } catch (e) { /* police système : sans gravité */ }
}

// ---------------------------------------------------------------- rendu
/** Crée le WebGLRenderer partagé (un seul par page). opts.pixelRatio : 1 pour le rendu MP4, ≤1.5 pour le site. */
export function makeRenderer(canvas, o = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(o.pixelRatio ?? 1);
  r.setSize(o.w ?? W, o.h ?? H, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = o.shadows ?? true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

/** Scène + caméra + éclairage par défaut aux couleurs de la palette active.
 *  o: { fov=30, fog=[près,loin]|false, fond, ombre:{aire, cible:[x,y,z]}, soleil:[x,y,z] }
 *  Retour : { scene, camera, hemi, sun, rim } */
export function makeStage(o = {}) {
  const scene = new THREE.Scene();
  const fond = o.fond ?? PAL.fond;
  scene.background = new THREE.Color(fond);
  if (o.fog !== false) { const f = o.fog || [11, 22]; scene.fog = new THREE.Fog(fond, f[0], f[1]); }
  const camera = new THREE.PerspectiveCamera(o.fov ?? 30, W / H, 0.1, o.far ?? 80);
  const L = lights(scene, o);
  return { scene, camera, ...L };
}
/** Éclairage 3 points : ciel doux + soleil chaud (ombres 1024) + contre-jour teinté. */
export function lights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(PAL.hemiCiel, PAL.hemiSol, o.hemi ?? 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, o.sunI ?? 2.4);
  sun.position.set(...(o.soleil || [3.5, 7, 4.5])); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const a = o.ombre?.aire ?? 4.2;
  Object.assign(sun.shadow.camera, { left: -a, right: a, top: a, bottom: -a * .8, near: 1, far: 24 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  sun.target.position.set(...(o.ombre?.cible || [-0.2, 0.6, -0.6])); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(PAL.contre, o.rimI ?? 0.9); rim.position.set(-5, 4, -4); scene.add(rim);
  return { hemi, sun, rim };
}

// ---------------------------------------------------------------- caméra pilotée par t
/** Place la caméra en orbite autour d'une cible. az : azimut (rad, 0 = face +z), R : distance, h : hauteur. */
export function orbit(camera, target, az, R, h) {
  camera.position.set(target.x + Math.sin(az) * R, h, target.z + Math.cos(az) * R); camera.lookAt(target);
}
/** Plan de caméra = { pos:[x,y,z], look:[x,y,z], fov? }. camShots interpole entre des plans datés :
 *  camShots(camera, t, [ [0, planA], [8, planA2], [8.6, planB], ... ])
 *  Deux clés proches (≤ ~1 s) = raccord rapide ; clés éloignées = travelling lent. Interpolation lissée. */
export function camShots(camera, t, ks, ease = smoother) {
  let a = ks[0], b = ks[0], u = 0;
  if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1];
  else for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { a = ks[i - 1]; b = ks[i]; u = ease(prog(t, a[0], b[0])); break; }
  const A = a[1], B = b[1];
  camera.position.set(lerp(A.pos[0], B.pos[0], u), lerp(A.pos[1], B.pos[1], u), lerp(A.pos[2], B.pos[2], u));
  camera.lookAt(lerp(A.look[0], B.look[0], u), lerp(A.look[1], B.look[1], u), lerp(A.look[2], B.look[2], u));
  const fov = lerp(A.fov ?? 30, B.fov ?? 30, u);
  if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
/** Travelling avant/arrière simple : de planA à planB entre t0 et t1. */
export const dolly = (camera, t, t0, t1, A, B) => camShots(camera, t, [[t0, A], [t1, B]]);
/** Petit flottement de caméra (respiration du plan), déterministe. À appeler APRÈS camShots/orbit. */
export function camDrift(camera, t, amp = .03) {
  camera.position.x += Math.sin(t * .5) * amp; camera.position.y += Math.sin(t * .37 + 1.2) * amp * .6;
}
