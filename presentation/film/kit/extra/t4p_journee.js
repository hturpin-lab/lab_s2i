// kit/extra/t4p_journee.js — props de la scène T+ (STI2D) « Une journée en STI2D » : le temps qui passe.
//   horloge({ parent, x, y, z, r }) : horloge murale (cadran sans chiffres) → regler(heure) (8.5 = 8 h 30)
//   fenetreJour({ parent, x, y, z, w, h }) : fenêtre sur le relief, ciel teinté selon l'heure + soleil qui traverse → heure(h)
//   ventilateur({ parent, x, y, z, ry }) : ventilateur de bureau (le « vent » du banc d'essai) → tourner(angle, k), bouton(k)
//   barreLED({ parent, x, y, z, ry, n }) : petite carte à n LED (jauge d'énergie produite) → niveau(k 0..1)
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import { TAU, clamp, lerp, mat, matBasic, matGlow, mesh, box, cyl, sph, group, canvasTex, glow } from '../core.js';
import { reliefTex } from '../env.js';

export function horloge(o = {}) {
  const r = o.r ?? .28; const root = group(o.parent, o.x ?? 0, o.y ?? 2.5, o.z ?? 0);
  const face = canvasTex(256, 256, g => { g.fillStyle = '#fbfdfb'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill();
    g.strokeStyle = hex(PAL.primaire); g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 8 : 22; g.lineWidth = i % 5 ? 3 : 8;
      g.beginPath(); g.moveTo(128 + Math.cos(a) * (114 - l), 128 + Math.sin(a) * (114 - l)); g.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); g.stroke(); } });
  const bord = mesh(cyl(r + .03, r + .03, .05, 32), mat(PAL.primaire), 0, 0, 0, root); bord.rotation.x = Math.PI / 2;
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map: face })); f.position.z = .027; root.add(f);
  const aiguille = (L, e, c, z) => { const p = group(root, 0, 0, z); mesh(box(e, L, .008), mat(c), 0, L / 2 - .02, 0, p).castShadow = false; return p; };
  const hA = aiguille(r * .55, .028, PAL.primaire, .034), mA = aiguille(r * .82, .018, PAL.primaire, .04), sA = aiguille(r * .85, .006, PAL.accent, .046);
  mesh(cyl(.018, .018, .02, 10), mat(PAL.accent), 0, 0, .05, root).rotation.x = Math.PI / 2;
  const regler = (h) => { hA.rotation.z = -(h % 12) / 12 * TAU; mA.rotation.z = -(h % 1) * TAU; sA.rotation.z = -((h * 60) % 1) * TAU; };
  regler(8); return { root, regler };
}

export function fenetreJour(o = {}) {
  const W = o.w ?? 2.4, H = o.h ?? 1.44; const root = group(o.parent, o.x ?? 2.4, o.y ?? 2.05, o.z ?? -3.17);
  const ciel = new THREE.MeshBasicMaterial({ map: reliefTex(), fog: false });
  mesh(new THREE.PlaneGeometry(W, H), ciel, 0, 0, 0, root).castShadow = false;
  // soleil (disque + halo) juste devant le paysage, dans le cadre
  const sol = new THREE.Mesh(new THREE.CircleGeometry(.11, 20), matBasic(0xfff2c0, { fog: false })); root.add(sol);
  const halo = glow(0xffe08a, .7, root); halo.material.depthTest = true;
  const fm = mat(0xdbe8dd);
  [[0, H / 2 + .04, W + .16, .08], [0, -H / 2 - .04, W + .16, .08], [-W / 2 - .04, 0, .08, H + .16], [W / 2 + .04, 0, .08, H + .16], [0, 0, .05, H], [0, 0, W, .05]].forEach(([x, y, w, h]) =>
    mesh(box(w, h, .06), fm, x, y, .03, root));
  mesh(box(W + .3, .06, .22), fm, 0, -H / 2 - .08, .1, root);
  const cMatin = new THREE.Color(0xffffff), cMidi = new THREE.Color(0xfff6e4), cSoir = new THREE.Color(0xffa877);
  const heure = (h) => { const u = clamp((h - 7) / 12); // 7 h → 19 h
    sol.position.set(lerp(-W * .4, W * .4, u), H * (.34 - 1.1 * (u - .5) * (u - .5) * 2), .01); halo.position.copy(sol.position).setZ(.02);
    const soir = clamp((h - 15.5) / 3); ciel.color.copy(cMatin).lerp(cMidi, clamp((h - 9) / 4)).lerp(cSoir, soir);
    sol.material.color.setHex(0xfff2c0).lerp(new THREE.Color(0xff9a50), soir); halo.material.color.setHex(0xffe08a).lerp(new THREE.Color(0xff8a40), soir); halo.material.opacity = .85; };
  heure(8); return { root, heure };
}

export function ventilateur(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); root.rotation.y = o.ry ?? 0; const s = o.echelle ?? 1; root.scale.setScalar(s);
  mesh(box(.16, .025, .12), mat(PAL.neutre), 0, .0125, 0, root);
  mesh(cyl(.012, .015, .16, 6), mat(PAL.neutre), 0, .1, 0, root);
  const btM = matGlow(COMMUN.vertLed, 0x2b3a32); mesh(box(.03, .012, .03), btM, .05, .03, .03, root).castShadow = false;
  const tete = group(root, 0, .2, 0);
  mesh(new THREE.TorusGeometry(.1, .008, 4, 18), mat(PAL.clair), 0, 0, .01, tete).castShadow = false;
  mesh(cyl(.035, .035, .05, 10), mat(PAL.neutre), 0, 0, -.03, tete).rotation.x = Math.PI / 2;
  const hel = group(tete, 0, 0, .012);
  for (let i = 0; i < 3; i++) { const a = group(hel); a.rotation.z = i * TAU / 3; const p = mesh(box(.05, .085, .006), mat(PAL.accent), 0, .05, 0, a); p.rotation.y = .45; p.castShadow = false; }
  const airM = matBasic(0xffffff, { transparent: true, opacity: 0, depthWrite: false });
  const airs = [0, 1, 2].map(i => { const m = mesh(box(.07, .006, .004), airM.clone(), 0, 0, 0, root); m.castShadow = false; return m; });
  return { root, tete,
    tourner: (a, k = 1) => { hel.rotation.z = a; airs.forEach((m, i) => { const u = ((a / TAU) * .3 + i / 3) % 1; m.position.set((i - 1) * .05, .2 + Math.sin(i * 2.1) * .04, .06 + u * .45); m.rotation.y = Math.PI / 2; m.material.opacity = clamp(k) * Math.sin(u * Math.PI) * .9; }); },
    bouton: (k) => btM.userData.set(clamp(k)), boutonW: () => root.localToWorld(new THREE.Vector3(.05, .04, .03)) };
}

export function barreLED(o = {}) {
  const n = o.n ?? 5; const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); root.rotation.y = o.ry ?? 0;
  mesh(box(.06 + n * .05, .012, .09), mat(COMMUN.pcb), 0, .006, 0, root);
  const cols = [COMMUN.vertLed, COMMUN.vertLed, 0xc6ff3d, PAL.accentClair, PAL.accent];
  const leds = []; for (let i = 0; i < n; i++) { const c = cols[Math.min(cols.length - 1, Math.floor(i / n * cols.length))]; const m = matGlow(c, 0x2b3a32);
    mesh(box(.03, .03, .03), m, -(n - 1) * .025 + i * .05, .027, 0, root).castShadow = false;
    const h = glow(c, .14, root); h.position.set(-(n - 1) * .025 + i * .05, .05, 0); h.material.depthTest = true; leds.push([m, h]); }
  const niveau = (k) => leds.forEach(([m, h], i) => { const on = clamp(k * n - i); m.userData.set(on); h.material.opacity = on * .9; });
  niveau(0); return { root, niveau };
}
