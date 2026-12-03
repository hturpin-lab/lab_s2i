// kit/extra/t4p_arene.js — props de la scène T4 (STI2D) : l'arène des robots du lycée.
//   arene({ parent, x, y, z, ry, h=.75 }) : grande table d'arène (3,6 × 2,2 m, dessus à y = h) avec trois zones :
//     course (piste ovale + ligne de départ + panneau CHRONO), sumo (dohyo), démineur (terrain + objet suspect + bac de sécurité).
//     Retour : { root, dessus (groupe posé sur le plateau : y = 0 = dessus), H (hauteur du dessus),
//       course: { centre, en(u) → {p, cap, tg} (local au dessus), longueur, chrono(texte, sous, k) },
//       sumo: { centre, R, hDohyo }, demineur: { colis (groupe), colisLed(k), bac (Vector3 local), centre } }
//   telecommande({ parent }) : petite radiocommande (pilote du robot démineur).
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import { TAU, clamp, mat, matBasic, matGlow, mesh, box, cyl, cone, sph, ico, group, canvasTex, glow, rrect, prng } from '../core.js';
import { gridTex } from '../env.js';
import { piste } from '../props.js';

export function arene(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); root.rotation.y = o.ry ?? 0;
  const H = o.h ?? .75, LX = 3.6, LZ = 2.2;
  // ---- la table d'arène (caisson + dessus quadrillé + liseré accent)
  mesh(box(LX, H - .04, LZ), mat(PAL.primaire), 0, (H - .04) / 2, 0, root);
  const gt = gridTex(PAL.plateau, { forte: rgba(PAL.trait, .55), fine: rgba(PAL.trait, .22) }); gt.repeat.set(LX / .8, LZ / .8);
  const top = mesh(box(LX, .04, LZ), [mat(PAL.meubleFonce), mat(PAL.meubleFonce), new THREE.MeshStandardMaterial({ map: gt, roughness: .9 }), mat(PAL.meubleFonce), mat(PAL.meubleFonce), mat(PAL.meubleFonce)], 0, H - .02, 0, root);
  top.castShadow = false;
  [[0, LZ / 2 + .01, LX + .04, .02], [0, -LZ / 2 - .01, LX + .04, .02]].forEach(([x, z, w, d]) => mesh(box(w, .05, d), mat(PAL.accent), x, H - .02, z, root).castShadow = false);
  [-1, 1].forEach(s => mesh(box(.02, .05, LZ + .04), mat(PAL.accent), s * (LX / 2 + .01), H - .02, 0, root).castShadow = false);
  // séparations de zones (bandes peintes)
  [-.28, .98].forEach(x => mesh(box(.03, .004, LZ - .1), mat(PAL.trait), x, H + .002, 0, root).castShadow = false);
  const dessus = group(root, 0, H, 0);
  const out = { root, dessus, H };

  // ================= COURSE : piste ovale (bordures blanches, revêtement sombre), ligne de départ en damier
  const cC = new THREE.Vector3(-1.04, 0, -.12), rx = .58, rz = .44;
  const pts = []; for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + i / 40 * TAU; pts.push([cC.x + Math.cos(a) * rx, cC.z + Math.sin(a) * rz]); } // u = 0 : ligne de départ (fond), sens +x
  piste(pts, { parent: dessus, largeur: .36, y: .003, couleur: 0xf1f5f1 });
  const P = piste(pts, { parent: dessus, largeur: .31, y: .005, couleur: 0x2a322d });
  const dam = canvasTex(64, 256, g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#ffffff' : '#10151c'; g.fillRect(x * 32, y * 32, 32, 32); } });
  const dep = new THREE.Mesh(new THREE.PlaneGeometry(.06, .31), new THREE.MeshBasicMaterial({ map: dam })); dep.rotation.x = -Math.PI / 2;
  dep.position.set(cC.x, .007, cC.z - rz); dessus.add(dep); // ligne de départ : milieu de la ligne droite du fond
  // pelouse intérieure
  const inn = mesh(new THREE.CircleGeometry(1, 28), mat(PAL.vif, { roughness: .9 }), cC.x, .004, cC.z, dessus); inn.rotation.x = -Math.PI / 2; inn.scale.set(rx - .17, rz - .17, 1); inn.castShadow = false;
  // panneau CHRONO (derrière la piste)
  const ch = group(dessus, -1.5, 0, -.86); ch.rotation.y = .5; const tex = canvasTex(640, 256);
  [-.36, .36].forEach(x => mesh(box(.03, .62, .03), mat(PAL.neutre), x, .31, 0, ch));
  mesh(box(.82, .36, .04), mat(0x1c2620), 0, .62, 0, ch);
  const ecr = new THREE.Mesh(new THREE.PlaneGeometry(.76, .304), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); ecr.position.set(0, .62, .021); ch.add(ecr);
  const chrono = (texte, sous = '', k = 0) => { const g = tex.userData.ctx; g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, 640, 256);
    g.fillStyle = hex(PAL.trait); g.font = '800 40px Inter, system-ui, sans-serif'; g.fillText('CHRONO', 34, 58);
    if (sous) { g.fillStyle = k > .5 ? hex(PAL.accent) : hex(PAL.clair); g.font = '800 40px Inter, system-ui, sans-serif'; const w = g.measureText(sous).width; g.fillText(sous, 606 - w, 58); }
    g.fillStyle = k > .5 ? hex(PAL.accent) : hex(PAL.ecranTrait); g.font = '900 150px "DejaVu Sans Mono", ui-monospace, monospace'; const w2 = g.measureText(texte).width; g.fillText(texte, (640 - w2) / 2, 210); tex.needsUpdate = true; };
  chrono('0:00.00');
  out.course = { centre: cC, en: P.en, longueur: P.longueur, chrono, panneau: ch };

  // ================= SUMO : dohyo noir, cercle blanc, lignes de départ
  const cS = new THREE.Vector3(.35, 0, -.08), RS = .42, hD = .05;
  mesh(cyl(RS + .04, RS + .06, hD, 32), mat(0x1d2420, { flatShading: false, roughness: .6 }), cS.x, hD / 2, cS.z, dessus);
  const anneau = mesh(new THREE.RingGeometry(RS - .03, RS, 40), matBasic(0xf1f5f1), cS.x, hD + .002, cS.z, dessus); anneau.rotation.x = -Math.PI / 2; anneau.castShadow = false;
  [-1, 1].forEach(s => { const l = mesh(box(.02, .003, .16), matBasic(PAL.accent), cS.x + s * .08, hD + .002, cS.z, dessus); l.castShadow = false; });
  out.sumo = { centre: cS, R: RS, hDohyo: hD };

  // ================= DÉMINEUR : terrain, cailloux, cônes, objet suspect, bac de sécurité
  const cD = new THREE.Vector3(1.38, 0, .02);
  const ter = mesh(box(.74, .012, 2.0), mat(0xc9b48a, { roughness: 1 }), cD.x, .006, cD.z, dessus); ter.castShadow = false;
  const R = prng(11); for (let i = 0; i < 9; i++) { const c = mesh(ico(.02 + R() * .025, 0), mat(i % 2 ? PAL.neutre : 0x8f8a7c), cD.x - .32 + R() * .64, .012, cD.z - .9 + R() * 1.8, dessus); c.castShadow = false; if (Math.abs(c.position.x - cD.x) < .2) c.position.x += .3 * Math.sign(c.position.x - cD.x || 1); }
  [[1.12, .2], [1.68, .2], [1.12, -.3], [1.68, -.3]].forEach(([x, z]) => { mesh(cone(.035, .09, 8), mat(PAL.accent), x, .057, z, dessus).castShadow = false; mesh(box(.07, .01, .07), mat(PAL.accent), x, .012, z, dessus).castShadow = false; });
  const colis = group(dessus, cD.x, 0, -.5); colis.scale.setScalar(.7);
  mesh(box(.11, .085, .13), mat(COMMUN.carton), 0, .0425, 0, colis); mesh(box(.112, .015, .04), mat(0xe9dcb4), 0, .0855, 0, colis).castShadow = false;
  const cm = matGlow(0xff3b30, 0x402020); mesh(box(.02, .012, .02), cm, .03, .092, .04, colis).castShadow = false;
  const ch2 = glow(0xff3b30, .14, colis); ch2.position.set(.03, .1, .04); ch2.material.depthTest = true;
  [[-.03, COMMUN.rouge], [-.01, PAL.vif]].forEach(([x, c]) => { const f = mesh(new THREE.TorusGeometry(.02, .003, 4, 8, Math.PI), mat(c), x, .09, -.02, colis); f.castShadow = false; });
  // bac de sécurité (à droite du terrain)
  const bac = group(dessus, 1.7, 0, -.5); bac.scale.setScalar(.8); const bm = mat(PAL.accent, { roughness: .6 }), bn = mat(0x2b2f36);
  mesh(box(.2, .012, .2), bn, 0, .006, 0, bac);
  [[0, .1, .2, .012], [0, -.1, .2, .012]].forEach(([x, z, w, d]) => mesh(box(w, .13, d), bm, x, .065, z, bac));
  [-1, 1].forEach(s => mesh(box(.012, .13, .2), bm, s * .1, .065, 0, bac));
  for (let i = 0; i < 3; i++) mesh(box(.035, .132, .203), bn, -.06 + i * .06, .065, 0, bac).castShadow = false;
  out.demineur = { centre: cD, colis, bac, colisLed: (k) => { cm.userData.set(k); ch2.material.opacity = k * .9; } };
  out.demineur.colisLed(1);
  return out;
}

/** Radiocommande (deux manches + antenne). Avant = +z (vers le pilote : poignées vers -z). */
export function telecommande(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh(box(.17, .035, .1), mat(0x2b2f36), 0, 0, 0, root);
  [-.05, .05].forEach(x => { mesh(cyl(.012, .012, .01, 8), mat(PAL.neutre), x, .02, 0, root).castShadow = false; mesh(cyl(.005, .005, .04, 5), mat(0x1a1f26), x, .04, 0, root).castShadow = false; mesh(sph(.01, 6, 5), mat(PAL.accent), x, .06, 0, root).castShadow = false; });
  mesh(cyl(.004, .004, .14, 4), mat(0x1a1f26), .07, .07, -.04, root).castShadow = false;
  const lm = matGlow(COMMUN.vertLed, 0x203a28); mesh(box(.012, .008, .012), lm, 0, .02, .035, root).castShadow = false; lm.userData.set(1);
  return { root };
}
