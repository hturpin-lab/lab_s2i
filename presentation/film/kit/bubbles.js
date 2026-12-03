// kit/bubbles.js — bulles d'idées, pastilles « Ça marche ! », éclats : sprites 3D toujours face caméra,
// dessinés par-dessus la scène (depthTest off), pilotés par t.
import * as THREE from 'three';
import { PAL, COMMUN, hex } from './palette.js';
import { TAU, clamp, sstep, pulse, backOut, canvasTex, rrect, sprite, prog } from './core.js';

const FONT = 'Inter, system-ui, sans-serif';
const cache = new Map();
const memo = (k, f) => { const key = PAL.nom + ':' + k; if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };

/** Icônes disponibles pour bulle(). Chaque fonction dessine dans un carré 256×256. */
export const ICONES = {
  ampoule(g) { g.strokeStyle = hex(PAL.accent); g.lineWidth = 9; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a = -Math.PI + i / 6 * Math.PI; g.beginPath(); g.moveTo(128 + Math.cos(a) * 66, 100 + Math.sin(a) * 66); g.lineTo(128 + Math.cos(a) * 84, 100 + Math.sin(a) * 84); g.stroke(); }
    g.fillStyle = hex(PAL.accent); g.beginPath(); g.arc(128, 100, 46, 0, TAU); g.fill();
    g.fillStyle = hex(PAL.accentClair); g.beginPath(); g.arc(112, 86, 14, 0, TAU); g.fill();
    g.fillStyle = hex(PAL.primaire); rrect(g, 106, 146, 44, 14, 5); g.fill(); rrect(g, 108, 164, 40, 12, 5); g.fill(); rrect(g, 116, 180, 24, 10, 5); g.fill(); },
  engrenage(g) { g.translate(128, 128); g.fillStyle = hex(PAL.primaire); g.beginPath();
    const n = 9; for (let i = 0; i < n * 2; i++) { const a0 = i / (n * 2) * TAU, a1 = (i + 1) / (n * 2) * TAU, r = i % 2 ? 58 : 76;
      g.lineTo(Math.cos(a0 + .06) * r, Math.sin(a0 + .06) * r); g.lineTo(Math.cos(a1 - .06) * r, Math.sin(a1 - .06) * r); }
    g.closePath(); g.fill(); g.fillStyle = hex(PAL.clair); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill();
    g.fillStyle = hex(PAL.accent); g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill(); },
  eclair(g) { g.fillStyle = hex(PAL.accent); g.beginPath(); [[150, 40], [84, 140], [124, 140], [100, 220], [176, 108], [134, 108]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); },
  question(g) { g.fillStyle = hex(PAL.primaire); g.font = `900 170px ${FONT}`; g.textAlign = 'center'; g.fillText('?', 128, 185); },
  exclamation(g) { g.fillStyle = COMMUN.rouge ? '#d33a2c' : '#d33a2c'; g.font = `900 170px ${FONT}`; g.textAlign = 'center'; g.fillText('!', 128, 185); },
  coche(g) { g.fillStyle = '#25b46a'; g.beginPath(); g.arc(128, 124, 70, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 18; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(94, 126); g.lineTo(120, 154); g.lineTo(166, 96); g.stroke(); },
  code(g) { g.strokeStyle = hex(PAL.primaire); g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(96, 80); g.lineTo(56, 124); g.lineTo(96, 168); g.moveTo(160, 80); g.lineTo(200, 124); g.lineTo(160, 168); g.stroke();
    g.strokeStyle = hex(PAL.accent); g.beginPath(); g.moveTo(140, 70); g.lineTo(116, 178); g.stroke(); },
  wifi(g) { g.strokeStyle = hex(PAL.primaire); g.lineWidth = 15; g.lineCap = 'round'; [86, 56, 26].forEach(r => { g.beginPath(); g.arc(128, 176, r, -Math.PI * .78, -Math.PI * .22); g.stroke(); });
    g.fillStyle = hex(PAL.accent); g.beginPath(); g.arc(128, 176, 14, 0, TAU); g.fill(); },
};

/** Bulle d'idée (nuage rond + icône). icone : clé de ICONES ou fonction (g) => {} dessinant en 256×256.
 *  o: { taille=.5 (m), tourne=false (icône qui tourne : engrenage) }
 *  Retour : { fond, icone, montrer(t, t0, t1, ancreW, camera, { dx=.28 (décalage à droite, négatif = à gauche), dy=.5 }) } */
export function bulle(scene, icone = 'ampoule', o = {}) {
  const T = o.taille ?? .5;
  const fondT = memo('bulle', () => canvasTex(256, 256, g => {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(130, 112, 94, 0, TAU); g.fill();
    g.fillStyle = hex(PAL.clair); g.strokeStyle = hex(PAL.trait); g.lineWidth = 5;
    g.beginPath(); g.arc(128, 106, 92, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(70, 214, 16, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.arc(46, 242, 9, 0, TAU); g.fill(); g.stroke(); }));
  const icoT = typeof icone === 'function' ? canvasTex(256, 256, icone) : memo('ico:' + icone, () => canvasTex(256, 256, ICONES[icone] || ICONES.ampoule));
  const fond = sprite(fondT, T, T, scene, { order: 10 }); const ic = sprite(icoT, T * .64, T * .64, scene, { order: 11 });
  fond.material.opacity = ic.material.opacity = 0;
  const tourne = o.tourne ?? icone === 'engrenage';
  const montrer = (t, t0, t1, ancre, camera, p = {}) => {
    const k = pulse(t, t0, t0 + .3, t1 - .35, t1); fond.visible = ic.visible = k > 0.001; if (!fond.visible) return;
    const pp = backOut(sstep(t0, t0 + .35, t)); const dx = p.dx ?? .28, dy = p.dy ?? .5;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const pos = ancre.clone().addScaledVector(right, dx); pos.y += dy + .07 * prog(t, t0, t1);
    const s = pp * (1 - .3 * (1 - k));
    fond.position.copy(pos); fond.scale.set(T * s * (dx < 0 ? -1 : 1), T * s, 1); fond.material.opacity = k;
    ic.position.copy(pos); ic.position.y += .09 * T * s; ic.scale.set(T * .64 * s, T * .64 * s, 1); ic.material.opacity = k;
    ic.material.rotation = tourne ? -TAU * (t - t0) / 2 : Math.sin(TAU * t) * .06;
  };
  return { fond, icone: ic, montrer };
}

/** Pastille de validation (« Ça marche ! », « Raté… », « Gagné ! »). o: { ok=true (coche verte) | false (croix rouge-orangé), largeur=.78 (m) }
 *  Retour : { sprite, montrer(t, t0, t1, ancreW, camera, { dx=-.56, dy=.24 }) } */
export function pastille(scene, texte = 'Ça marche !', o = {}) {
  const ok = o.ok !== false;
  const tex = canvasTex(560, 150, g => { g.font = `800 60px ${FONT}`;
    g.fillStyle = 'rgba(0,0,0,.3)'; rrect(g, 8, 14, 544, 130, 65); g.fill();
    g.fillStyle = hex(PAL.nuit); rrect(g, 4, 6, 544, 130, 65); g.fill();
    g.strokeStyle = hex(PAL.trait); g.lineWidth = 4; rrect(g, 6, 8, 540, 126, 63); g.stroke();
    g.fillStyle = ok ? '#25b46a' : '#e8590c'; g.beginPath(); g.arc(70, 71, 46, 0, TAU); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    if (ok) { g.moveTo(48, 72); g.lineTo(64, 90); g.lineTo(94, 52); } else { g.moveTo(52, 53); g.lineTo(88, 89); g.moveTo(88, 53); g.lineTo(52, 89); } g.stroke();
    g.fillStyle = hex(PAL.clair); const w = g.measureText(texte).width; const sx = Math.min(1, 390 / w); g.save(); g.translate(136, 93); g.scale(sx, 1); g.fillText(texte, 0, 0); g.restore(); });
  const L = o.largeur ?? .78, Hh = L * 150 / 560; const s = sprite(tex, L, Hh, scene, { order: 12 }); s.material.opacity = 0;
  const montrer = (t, t0, t1, ancre, camera, p = {}) => { const k = pulse(t, t0, t0 + .3, t1 - .35, t1); s.visible = k > .001; if (!s.visible) return;
    const pp = backOut(sstep(t0, t0 + .35, t)); const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    s.position.copy(ancre).addScaledVector(right, p.dx ?? -.56); s.position.y += (p.dy ?? .24) + .05 * prog(t, t0, t1);
    s.scale.set(L * pp, Hh * pp, 1); s.material.opacity = k; };
  return { sprite: s, montrer };
}

/** Éclat (rayons qui jaillissent : tope-là, réussite). Retour : { sprite, jouer(t, t0, posW, taille=.7, duree=.5) } */
export function eclat(scene, o = {}) {
  const tex = memo('eclat', () => canvasTex(256, 256, g => { g.translate(128, 128); g.strokeStyle = hex(o.couleur ?? PAL.accent); g.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.lineWidth = i % 2 ? 7 : 11; const r0 = i % 2 ? 62 : 52, r1 = i % 2 ? 96 : 118;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); } }));
  const s = sprite(tex, .5, .5, scene, { order: 11 }); s.material.opacity = 0;
  const jouer = (t, t0, pos, taille = .7, d = .5) => { const u = clamp((t - t0) / d); const on = t > t0 && u < 1; s.visible = on; if (!on) return;
    s.position.copy(pos); s.scale.setScalar(taille * (.36 + u * .64)); s.material.opacity = Math.sin(u * Math.PI); s.material.rotation = u * .3; };
  return { sprite: s, jouer };
}
