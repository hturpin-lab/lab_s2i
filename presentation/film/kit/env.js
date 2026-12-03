// kit/env.js — décors réutilisables, aux couleurs de la palette active.
//   salle(scene, o)    : salle d'ingénierie (sol plan quadrillé, murs, fenêtre sur relief réunionnais, étagère, imprimante 3D)
//   plateau(scene, o)  : studio/diorama neutre quadrillé pour les scènes « objets »
//   paysage(scene, o)  : paysage réunionnais simple (mer, volcan stylisé, collines, soleil, nuages)
import * as THREE from 'three';
import { PAL, hex } from './palette.js';
import { TAU, mat, mesh, box, cyl, cone, ico, group, canvasTex, prng, noShadow } from './core.js';
import { imprimante3D, plante } from './props.js';

/** Texture de quadrillage « plan d'ingénieur » (répétable). */
export function gridTex(fond = PAL.sol, o = {}) {
  const t = canvasTex(512, 512, (g, w) => {
    g.fillStyle = hex(fond); g.fillRect(0, 0, w, w);
    for (let i = 0; i <= 16; i++) { const p = i * 32 + 0.5; const fort = i % 4 === 0;
      g.strokeStyle = fort ? (o.forte || PAL.grilleForte) : (o.fine || PAL.grilleFine); g.lineWidth = fort ? 2 : 1;
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Texture « vue par la fenêtre » : relief réunionnais stylisé (pitons, remparts), soleil bas. */
export function reliefTex() {
  return canvasTex(800, 480, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, PAL.ciel[0]); gr.addColorStop(.62, PAL.ciel[1]); gr.addColorStop(1, PAL.ciel[2]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const ridge = (pts, col) => { g.beginPath(); g.moveTo(0, h); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(w, h); g.closePath(); g.fillStyle = col; g.fill(); };
    g.fillStyle = 'rgba(255,236,170,.95)'; g.beginPath(); g.arc(640, 120, 26, 0, TAU); g.fill();
    ridge([[0, 300], [90, 250], [170, 205], [240, 150], [300, 118], [350, 140], [420, 210], [520, 240], [610, 220], [700, 262], [800, 250]], PAL.relief[0]);
    ridge([[0, 360], [120, 330], [260, 300], [380, 330], [500, 310], [640, 345], [800, 330]], PAL.relief[1]);
    ridge([[0, 420], [200, 400], [420, 418], [600, 398], [800, 410]], PAL.relief[2]);
  });
}

/** Salle d'ingénierie. Repère : sol y=0, mur du fond z=-3.2, mur gauche x=-4.6, caméra côté +z.
 *  o: { fenetre:true, etagere:true, lampes:true, plante:false, fenetreX:2.6, etagereX:-0.4 }
 *  Retour : { root, sol, murFond, murGauche, fenetre, etagere, imprimante, lampes[] } */
export function salle(scene, o = {}) {
  const root = group(scene);
  const solT = gridTex(PAL.sol); solT.repeat.set(14, 14);
  const sol = mesh(new THREE.PlaneGeometry(28, 28), new THREE.MeshStandardMaterial({ map: solT, roughness: 0.95 }), 0, 0, 0, root);
  sol.rotation.x = -Math.PI / 2; sol.castShadow = false;
  const murT = gridTex(PAL.mur, { forte: PAL.grilleFine.replace(/[\d.]+\)$/, '.07)'), fine: PAL.grilleFine.replace(/[\d.]+\)$/, '.07)') }); murT.repeat.set(7, 2);
  const murFond = mesh(new THREE.PlaneGeometry(28, 8), new THREE.MeshStandardMaterial({ map: murT, roughness: 1 }), 0, 4, -3.2, root); murFond.castShadow = false;
  mesh(box(28, 0.12, 0.04), mat(PAL.plinthe), 0, 0.06, -3.18, root);
  const murGauche = mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: murT, roughness: 1, color: 0xb9c8de }), -4.6, 4, 2, root);
  murGauche.rotation.y = Math.PI / 2; murGauche.castShadow = false;
  const out = { root, sol, murFond, murGauche, lampes: [] };

  if (o.fenetre !== false) { // fenêtre sur le relief
    const win = group(root, o.fenetreX ?? 2.6, 2.05, -3.17);
    mesh(new THREE.PlaneGeometry(2.4, 1.44), new THREE.MeshBasicMaterial({ map: reliefTex(), fog: false }), 0, 0, 0, win).castShadow = false;
    const fm = mat(0xcfdbe9);
    [[0, .76, 2.56, .08], [0, -.76, 2.56, .08], [-1.24, 0, .08, 1.6], [1.24, 0, .08, 1.6], [0, 0, .05, 1.44], [0, 0, 2.4, .05]].forEach(([x, y, w, h]) =>
      mesh(box(w, h, .06), fm, x, y, .03, win));
    mesh(box(2.7, .06, .22), fm, 0, -.8, .1, win);
    out.fenetre = win;
  }
  if (o.etagere !== false) { // étagère murale + imprimante 3D + boîtes
    const sh = group(root, o.etagereX ?? -0.4, 0, -3.0);
    mesh(box(2.2, .05, .38), mat(PAL.meuble), 0, 1.55, .19, sh);
    mesh(box(2.2, .05, .38), mat(PAL.meuble), 0, 2.25, .19, sh);
    out.imprimante = imprimante3D({ parent: sh, x: -.55, y: 1.575, z: .2 });
    mesh(cyl(.09, .09, .05, 10), mat(PAL.vif), .6, 1.6, .2, sh);
    [[.4, .2, .25, PAL.trait], [.75, .14, .3, PAL.meubleFonce], [-.1, .24, .22, 0xe6edf5]].forEach(([x, h, w, c]) => mesh(box(w, h, .26), mat(c), x, 2.275 + h / 2, .19, sh));
    mesh(box(.3, .16, .26), mat(PAL.neutre), .25, 1.655, .19, sh);
    out.etagere = sh;
  }
  if (o.lampes !== false) { // suspensions + lumière d'appoint chaude
    [[-0.6, -0.4], [1.3, -0.4]].forEach(([x, z]) => {
      const g = group(root, x, 3.4, z);
      mesh(cyl(.008, .008, 2, 4), mat(0x1a2a40), 0, 1.0, 0, g).castShadow = false;
      mesh(cyl(.09, .32, .26, 10, true), mat(PAL.primaire, { side: THREE.DoubleSide }), 0, 0, 0, g).castShadow = false;
      const b = new THREE.Mesh(new THREE.CircleGeometry(.29, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); b.rotation.x = Math.PI / 2; b.position.y = -.125; g.add(b);
      out.lampes.push(g);
    });
    const fill = new THREE.PointLight(0xffe2b0, 3.2, 6, 1.6); fill.position.set(0.35, 3.0, -0.4); root.add(fill); out.appoint = fill;
  }
  if (o.plante) out.plante = plante({ parent: root, x: 3.0, z: -2.75 });
  return out;
}

/** Plateau studio quadrillé (scènes objets, dioramas). Le fond se fond dans le brouillard.
 *  o: { taille=40, halo=true (tache claire au centre), socle: rayon|0 (disque surélevé), socleH=.12 }
 *  Retour : { root, sol, socle? } — poser les objets à y=0 (ou y=socleH sur le socle). */
export function plateau(scene, o = {}) {
  const root = group(scene); const S = o.taille ?? 40;
  const t = gridTex(PAL.sol); t.repeat.set(S / 2, S / 2);
  const sol = mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), 0, 0, 0, root);
  sol.rotation.x = -Math.PI / 2; sol.castShadow = false;
  const out = { root, sol };
  if (o.halo !== false) { // halo clair au sol sous le sujet
    const ht = canvasTex(256, 256, g => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(o.haloR ?? 9, o.haloR ?? 9), new THREE.MeshBasicMaterial({ map: ht, transparent: true, depthWrite: false, color: PAL.vif }));
    h.rotation.x = -Math.PI / 2; h.position.y = .004; root.add(h); out.halo = h;
  }
  if (o.socle) { const hh = o.socleH ?? .12;
    out.socle = mesh(cyl(o.socle, o.socle * 1.03, hh, 40), mat(PAL.plateau, { flatShading: false, roughness: .7 }), 0, hh / 2, 0, root);
    mesh(cyl(o.socle * 1.05, o.socle * 1.07, .03, 40), mat(PAL.meubleFonce, { flatShading: false }), 0, .015, 0, root);
  }
  return out;
}

/** Paysage réunionnais stylisé : mer, île, volcan (cratère lumineux), collines, soleil, nuages.
 *  Repère : la côte est vers +z (caméra côté +z, regard vers -z), volcan en (vx, vz).
 *  o: { volcan:[x,z]=[-3,-9], collines=7, nuages=5, seed=5 }
 *  Retour : { root, mer, ile, volcan, lave (mat à pulser : lave.emissiveIntensity), nuages[], soleil }
 *  Pour le ciel : scene.background = paysage.ciel (texture dégradée) est appliqué automatiquement ; fog conseillé [18, 60]. */
export function paysage(scene, o = {}) {
  const root = group(scene); const R = prng(o.seed ?? 5);
  const ciel = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, PAL.ciel[0]); gr.addColorStop(.55, PAL.ciel[1]); gr.addColorStop(.8, PAL.ciel[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.background = ciel;
  if (scene.fog) scene.fog.color.set(PAL.ciel[2]);
  // mer
  const mer = mesh(new THREE.PlaneGeometry(160, 160, 1, 1), mat(PAL.mer, { roughness: .35, metalness: .1, flatShading: false }), 0, -.02, 0, root);
  mer.rotation.x = -Math.PI / 2; mer.castShadow = false;
  // île : grand disque bas facetté
  const terre = mat(PAL.terre), terre2 = mat(new THREE.Color(PAL.terre).multiplyScalar(.8).getHex());
  const ile = mesh(cyl(13, 14.5, .5, 14), terre, -1, 0, -9, root); ile.scale.z = .62; ile.castShadow = false;
  mesh(cyl(14.6, 15.4, .12, 14), mat(0xe9dcb4), -1, -.02, -9, root).scale.z = .64; // plage
  // volcan
  const [vx, vz] = o.volcan || [-3, -9];
  const volcan = group(root, vx, .2, vz);
  mesh(cyl(.75, 4.6, 4.2, 9), terre2, 0, 2.1, 0, volcan);
  mesh(cyl(1.6, 6.5, 1.6, 9), terre, 0, .8, 0, volcan).rotation.y = .4;
  const lave = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 1.2, flatShading: true });
  mesh(cyl(.62, .5, .14, 9), lave, 0, 4.16, 0, volcan).castShadow = false;
  // collines / pitons
  const n = o.collines ?? 7;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + .2 + R() * .3; const d = 6 + R() * 5; const h = 1 + R() * 1.8;
    const c = mesh(cone(1.4 + R() * 1.4, h, 6), i % 2 ? terre : terre2, vx + Math.cos(a) * d * 1.3, .2 + h / 2, vz + 3.5 + Math.sin(a) * d * .25 - 2, root); c.rotation.y = R() * 3; }
  // soleil
  const soleil = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false })); soleil.position.set(9, 8.5, -30); root.add(soleil);
  // nuages
  const nuages = [];
  for (let i = 0; i < (o.nuages ?? 5); i++) { const g = group(root, -12 + i * 6 + R() * 2, 5.5 + R() * 2, -16 - R() * 6);
    const m = mat(0xffffff, { roughness: 1 });
    for (let k = 0; k < 4; k++) mesh(ico(.6 + R() * .5, 0), m, (k - 1.5) * .8, R() * .3, R() * .4, g).scale.y = .6;
    noShadow(g); nuages.push(g); }
  return { root, mer, ile, volcan, lave, nuages, soleil, ciel };
}
