// kit/extra/t4p_maison.js — props de la scène T4 (STI2D) : maquette de maison domotique EN COUPE + téléphone HD.
//   maisonCoupe({ parent, x, y, z, ry, echelle }) : maison de maquette, façade avant OUVERTE (on voit les 3 pièces),
//     toit à deux pans, porte sur le pignon droit (+x), jardin, clôture et portail coulissant devant, carte « récepteur ».
//     Repère : y = 0 = dessus du socle ; avant = +z ; ≈ 1,9 × 1,3 m (socle), 0,85 m de haut.
//     Pilotage : lumiere(i, k) (i = 0 chambre, 1 salon, 2 bureau) · ventilo(angle, k) · coffre(k) · porte(k) · portail(k) · recepteur(k)
//     points{ piece[3], ventilo, coffre, porte, portail, recepteur } : ancres LOCALES (toW(maison.root, ...p) pour le monde)
//   telephone({ parent, couleur }) : smartphone à écran 360×740 (lisible en gros plan), écran dessiné par ecranMaison().
//     draw(t, o) ; tuile(i) → point LOCAL au centre de la tuile i (pour le doigt) ; normale locale +z.
//   ecranMaison(g, w, h, t, o) : appli « Ma maison » — 6 tuiles (Lumières, Ventilation, Coffre-fort, Porte, Portail, Nuit).
//     o: { on: [k0..k5] (tuile allumée 0..1), tap: index, tapK: 0..1 (onde du doigt), pieces: 0..3 (pièces éclairées) }
import * as THREE from 'three';
import { PAL, COMMUN, hex, rgba } from '../palette.js';
import { TAU, clamp, lerp, mat, matBasic, matGlow, mesh, box, cyl, cone, sph, ico, group, canvasTex, glow, rrect } from '../core.js';

let _flaque = null;
/** Texture de flaque de lumière (dégradé radial), partagée. */
function flaqueTex() {
  if (_flaque) return _flaque;
  _flaque = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,226,150,1)'); gr.addColorStop(.55, 'rgba(255,214,130,.45)'); gr.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  return _flaque;
}

export function maisonCoupe(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); root.rotation.y = o.ry ?? 0; if (o.echelle) root.scale.setScalar(o.echelle);
  const W = 1.3, D = .62, Hm = .4, ep = .025, z0 = -.5, z1 = z0 + D; // mur du fond en z0, façade ouverte en z1
  const xs = [-W / 2, -.22, .22, W / 2];                             // limites des 3 pièces
  const cx = [0, 1, 2].map(i => (xs[i] + xs[i + 1]) / 2);
  const murExt = mat(PAL.clair), murInt = mat(0xb4c6b8), bois = mat(COMMUN.carton, { roughness: .9 }), sombre = mat(0x3b4a42);
  // ---- socle, jardin, allée
  mesh(box(1.9, .04, 1.32), mat(PAL.plateau), .1, -.02, 0, root);
  mesh(box(1.9, .012, .02), mat(PAL.accent), .1, -.002, .66, root).castShadow = false;
  const herbe = mesh(box(1.84, .006, .44), mat(PAL.vegetation), .1, .003, .4, root); herbe.castShadow = false;
  mesh(box(.3, .006, 1.2), mat(PAL.vegetation), .9, .003, -.1, root).castShadow = false;
  [[.66, .5], [.78, .3], [.86, .1], [.86, -.08]].forEach(([x, z]) => mesh(box(.11, .01, .09), mat(PAL.meuble), x, .007, z, root).castShadow = false);
  // ---- sol des pièces (dalle bois)
  const sols = [0, 1, 2].map(i => { const m = mat(0x7d6a4c, { roughness: .9 }); mesh(box(xs[i + 1] - xs[i], .02, D), m, cx[i], .01, (z0 + z1) / 2, root); return m; });
  // ---- murs : fond (un pan par pièce, émissif quand la pièce est éclairée), pignons, cloisons, plafond
  const fonds = [0, 1, 2].map(i => { const m = mat(0x5e7366, { emissive: 0xffc870, emissiveIntensity: 0 });
    mesh(box(xs[i + 1] - xs[i], Hm, ep), m, cx[i], Hm / 2 + .02, z0 + ep / 2, root); return m; });
  mesh(box(W + ep * 2, Hm, ep), murExt, 0, Hm / 2 + .02, z0 - ep / 2, root); // parement extérieur du fond
  mesh(box(ep, Hm, D + ep), murExt, -W / 2 - ep / 2, Hm / 2 + .02, (z0 + z1) / 2 - ep / 2, root); // pignon gauche
  // pignon droit avec l'ouverture de la porte (z de -.3 à -.12, h .27)
  const pz0 = -.3, pz1 = -.12, ph = .27, xr = W / 2 + ep / 2;
  mesh(box(ep, Hm, pz0 - (z0 - ep)), murExt, xr, Hm / 2 + .02, (z0 - ep + pz0) / 2, root);
  mesh(box(ep, Hm, z1 - pz1), murExt, xr, Hm / 2 + .02, (pz1 + z1) / 2, root);
  mesh(box(ep, Hm - ph, pz1 - pz0), murExt, xr, ph + .02 + (Hm - ph) / 2, (pz0 + pz1) / 2, root);
  [-.22, .22].forEach(x => mesh(box(.018, Hm, D), murInt, x, Hm / 2 + .02, (z0 + z1) / 2, root));
  // tranche des murs coupés (liseré accent : « maquette en coupe »)
  const tr = mat(PAL.accent);
  [-W / 2 - ep / 2, -.22, .22, W / 2 + ep / 2].forEach(x => mesh(box(.03, Hm, .012), tr, x, Hm / 2 + .02, z1 + .004, root).castShadow = false);
  mesh(box(W + .05, .03, .012), tr, 0, Hm + .035, z1 + .004, root).castShadow = false;
  // plafond + toit à deux pans (faîtage le long de z) + fronton fermé
  mesh(box(W + ep * 2, .03, D + ep), mat(PAL.meuble), 0, Hm + .035, (z0 + z1) / 2 - ep / 2, root);
  const hT = .38, demi = W / 2 + .06, pente = Math.atan2(hT, demi), Lp = Math.hypot(demi, hT) + .02;
  const toitM = mat(PAL.accent, { roughness: .7 });
  [-1, 1].forEach(s => { const t = mesh(box(Lp, .035, D + .1), toitM, s * demi / 2, Hm + .05 + hT / 2, (z0 + z1) / 2 - ep / 2, root); t.rotation.z = -s * pente; });
  const fr = new THREE.Shape(); fr.moveTo(-W / 2, 0); fr.lineTo(W / 2, 0); fr.lineTo(0, hT - .02); fr.closePath();
  [z1 - .01, z0 - ep - .002].forEach(z => mesh(new THREE.ShapeGeometry(fr), mat(PAL.clair, { side: THREE.DoubleSide }), 0, Hm + .05, z, root));
  const oeil = mesh(cyl(.055, .055, .012, 12), mat(PAL.primaire), 0, Hm + .17, z1 - .004, root); oeil.rotation.x = Math.PI / 2; oeil.castShadow = false;

  // ---- mobilier : chambre (lit), salon (canapé, plante, cadre), bureau (table, chaise)
  mesh(box(.3, .05, .2), mat(PAL.meuble), cx[0] + .03, .05, -.2, root); mesh(box(.3, .02, .19), mat(PAL.clair), cx[0] + .03, .085, -.2, root);
  mesh(box(.07, .03, .16), mat(0xffffff), cx[0] - .09, .105, -.2, root); mesh(box(.18, .025, .195), mat(PAL.vif), cx[0] + .08, .1, -.2, root);
  mesh(box(.28, .06, .1), mat(PAL.primaire), cx[1], .05, z0 + .08, root); mesh(box(.28, .09, .03), mat(PAL.primaire), cx[1], .12, z0 + .035, root);
  [-1, 1].forEach(s => mesh(box(.03, .08, .1), mat(PAL.primaire), cx[1] + s * .14, .08, z0 + .08, root));
  mesh(box(.12, .04, .07), bois, cx[1], .04, -.15, root);
  mesh(cyl(.03, .025, .05, 7), mat(PAL.clair), cx[1] + .16, .045, -.05, root); mesh(ico(.05, 0), mat(PAL.vegetation), cx[1] + .16, .11, -.05, root);
  mesh(box(.14, .09, .008), mat(PAL.vif), cx[1], .28, z0 + ep + .004, root).castShadow = false;
  mesh(box(.22, .015, .1), bois, cx[2] + .04, .14, z0 + .07, root);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mesh(box(.012, .13, .012), sombre, cx[2] + .04 + a * .1, .075, z0 + .07 + b * .04, root).castShadow = false);
  mesh(box(.07, .05, .005), mat(PAL.ecran), cx[2] + .04, .18, z0 + .04, root).castShadow = false;
  mesh(box(.07, .015, .07), mat(PAL.neutre), cx[2] + .04, .08, z0 + .17, root); mesh(box(.07, .08, .012), mat(PAL.neutre), cx[2] + .04, .12, z0 + .2, root);

  // ---- éclairage : suspension par pièce (abat-jour, ampoule, halo, flaque au sol, mur du fond qui se réchauffe)
  const _off = new THREE.Color(0x5e7366), _on = new THREE.Color(0xfff3dc), _sOff = new THREE.Color(0x7d6a4c), _sOn = new THREE.Color(0xf0d4a4);
  const lampes = [0, 1, 2].map(i => { const g = group(root, cx[i], Hm + .02, (z0 + z1) / 2 - .04);
    mesh(cyl(.004, .004, .1, 4), sombre, 0, -.05, 0, g).castShadow = false;
    mesh(cyl(.025, .06, .05, 10, true), mat(PAL.primaire, { side: THREE.DoubleSide }), 0, -.115, 0, g).castShadow = false;
    const bm = matGlow(0xffe2a0, 0x6b6656); mesh(sph(.022, 8, 6), bm, 0, -.135, 0, g).castShadow = false;
    const h = glow(0xffd98a, .6, g); h.position.y = -.14; h.material.depthTest = true;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: flaqueTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    f.rotation.x = -Math.PI / 2; f.position.set(cx[i], .022, (z0 + z1) / 2); root.add(f);
    return { bm, h, f, fond: fonds[i] }; });

  // ---- ventilation : ventilateur mural (chambre, mur du fond)
  const vg = group(root, cx[0] - .06, .29, z0 + ep + .012);
  const anneau = mesh(new THREE.TorusGeometry(.065, .012, 5, 16), mat(PAL.neutre), 0, 0, 0, vg); anneau.castShadow = false;
  mesh(cyl(.06, .06, .008, 16), mat(0x2b3a32), 0, 0, -.006, vg).rotation.x = Math.PI / 2;
  const helice = group(vg, 0, 0, .006);
  for (let i = 0; i < 3; i++) { const a = group(helice); a.rotation.z = i * TAU / 3; const p = mesh(box(.032, .055, .004), mat(PAL.accent), 0, .03, 0, a); p.rotation.y = .5; p.castShadow = false; }
  mesh(cyl(.014, .014, .012, 8), mat(PAL.clair), 0, 0, .008, helice).rotation.x = Math.PI / 2;
  // filets d'air (3 traits qui s'éloignent du ventilateur quand il tourne)
  const airM = matBasic(0xffffff, { transparent: true, opacity: 0, depthWrite: false });
  const airs = [0, 1, 2].map(i => { const m = mesh(box(.05, .006, .004), airM.clone(), 0, 0, 0, root); m.castShadow = false; return m; });

  // ---- coffre-fort (bureau, au sol) : porte à charnière à gauche, voyant rouge → vert, samoussas à l'intérieur
  const cf = group(root, cx[2] - .06, .02, -.2); const acierF = mat(0x3b4a5e, { metalness: .5, roughness: .45 });
  const s = .15;
  mesh(box(s, s, .012), acierF, 0, s / 2, -s / 2 + .006, cf); mesh(box(.012, s, s), acierF, -s / 2 + .006, s / 2, 0, cf); mesh(box(.012, s, s), acierF, s / 2 - .006, s / 2, 0, cf);
  mesh(box(s, .012, s), acierF, 0, .006, 0, cf); mesh(box(s, .012, s), acierF, 0, s - .006, 0, cf);
  mesh(box(s - .024, s - .024, .004), mat(0x1c2620), 0, s / 2, -s / 2 + .014, cf).castShadow = false;
  const samM = mat(0xd9993f, { roughness: .6 });
  [[-.025, .0, .2], [.03, .01, -.3]].forEach(([x, z, r]) => { const sm = mesh(cyl(.04, .04, .018, 3), samM, x, .022, z, cf); sm.rotation.y = r; sm.castShadow = false; });
  const tresor = glow(0xffd98a, .2, cf); tresor.position.set(0, .05, 0); tresor.material.depthTest = true;
  const pivot = group(cf, -s / 2, 0, s / 2); const porteC = mat(0x4d6178, { metalness: .5, roughness: .4 });
  mesh(box(s, s, .016), porteC, s / 2, s / 2, .008, pivot);
  const molette = mesh(cyl(.022, .022, .012, 10), mat(0xc9d1db, { metalness: .7 }), s / 2 - .01, s / 2, .02, pivot); molette.rotation.x = Math.PI / 2;
  const voyM = matGlow(0xff3b30, 0x402020); mesh(box(.02, .012, .008), voyM, s / 2 + .04, s - .03, .018, pivot).castShadow = false;
  const voyH = glow(0xff3b30, .08, pivot); voyH.position.set(s / 2 + .04, s - .03, .03); voyH.material.depthTest = true;

  // ---- porte d'entrée (pignon droit), s'ouvre vers l'extérieur
  const pp = group(root, xr, .02, pz0); const pm = mat(PAL.primaire);
  mesh(box(.018, ph - .005, pz1 - pz0 - .004), pm, 0, (ph - .005) / 2, (pz1 - pz0) / 2, pp);
  mesh(sph(.01, 6, 5), mat(PAL.accent), .016, .13, pz1 - pz0 - .03, pp).castShadow = false;
  mesh(box(.012, .02, .08), mat(PAL.meubleFonce), xr + .03, .26, (pz0 + pz1) / 2, root).castShadow = false; // auvent
  const lampeP = matGlow(0xffe2a0, 0x6b6656); mesh(box(.02, .03, .02), lampeP, xr + .02, .23, pz1 + .03, root).castShadow = false;

  // ---- clôture + portail coulissant (devant, à droite)
  const zc = .6, cl = mat(PAL.neutre);
  const poteaux = [-.82, -.5, -.18, .14, .4, .9, 1.02]; poteaux.forEach(x => mesh(box(.03, .13, .03), cl, x, .065, zc, root));
  [[-.82, .4], [.9, 1.02]].forEach(([a, b]) => { [.045, .1].forEach(y => mesh(box(b - a, .015, .012), cl, (a + b) / 2, y, zc, root)); });
  const portail = group(root, .65, 0, zc + .03); const pgM = mat(PAL.accent, { roughness: .6 });
  [.04, .1].forEach(y => mesh(box(.46, .014, .014), pgM, 0, y, 0, portail));
  for (let i = 0; i < 6; i++) mesh(box(.012, .1, .012), pgM, -.2 + i * .08, .07, 0, portail);
  mesh(cyl(.012, .012, .02, 8), mat(COMMUN.pneu), -.2, .01, 0, portail).rotation.z = Math.PI / 2;
  mesh(cyl(.012, .012, .02, 8), mat(COMMUN.pneu), .2, .01, 0, portail).rotation.z = Math.PI / 2;
  const feuM = matGlow(PAL.accent, 0x5a4a30); mesh(box(.02, .02, .02), feuM, .9, .15, zc, root).castShadow = false; // feu clignotant du portail

  // ---- carte « récepteur » (le cerveau de la maison) : PCB + antenne + LED
  const rc = group(root, -.66, 0, .3);
  mesh(box(.16, .012, .11), mat(COMMUN.pcb), 0, .012, 0, rc); mesh(box(.04, .015, .04), mat(0x1a1f26), -.03, .025, 0, rc).castShadow = false;
  mesh(cyl(.004, .004, .14, 4), mat(0x1a1f26), .05, .09, -.03, rc).castShadow = false; mesh(sph(.009, 6, 5), mat(PAL.accent), .05, .16, -.03, rc).castShadow = false;
  const recM = matGlow(COMMUN.vertLed, 0x203a28); mesh(box(.015, .01, .015), recM, .03, .025, .03, rc).castShadow = false;
  const recH = glow(COMMUN.vertLed, .12, rc); recH.position.set(.03, .04, .03); recH.material.depthTest = true;

  const out = { root, lampes,
    lumiere: (i, k) => { const L = lampes[i]; k = clamp(k); L.bm.userData.set(k); L.h.material.opacity = k * .85; L.f.material.opacity = k * .85; L.fond.emissiveIntensity = k * .4; L.fond.color.copy(_off).lerp(_on, k); sols[i].color.copy(_sOff).lerp(_sOn, k); },
    ventilo: (a, k = 1) => { helice.rotation.z = a; airs.forEach((m, i) => { const u = ((a / TAU) * .35 + i / 3) % 1; m.position.set(vg.position.x + .07 + u * .22, vg.position.y + (i - 1) * .035, vg.position.z + .03 + u * .2);
      m.rotation.y = -.7; m.material.opacity = clamp(k) * Math.sin(u * Math.PI) * .8; }); },
    coffre: (k, ouvre = k) => { pivot.rotation.y = -clamp(ouvre) * 1.75; voyM.userData.set(1, clamp(k) > .5 ? COMMUN.vertLed : 0xff3b30); voyH.material.color.set(clamp(k) > .5 ? COMMUN.vertLed : 0xff3b30); voyH.material.opacity = .9; tresor.material.opacity = clamp(ouvre) * .9; },
    porte: (k) => { pp.rotation.y = clamp(k) * 1.45; lampeP.userData.set(clamp(k * 2)); },
    portail: (k, feu = 0) => { portail.position.x = lerp(.65, .2, clamp(k)); feuM.userData.set(feu); },
    recepteur: (k) => { recM.userData.set(clamp(k)); recH.material.opacity = clamp(k) * .9; },
    points: { piece: [0, 1, 2].map(i => new THREE.Vector3(cx[i], .2, (z0 + z1) / 2)), lampe: [0, 1, 2].map(i => new THREE.Vector3(cx[i], Hm - .12, (z0 + z1) / 2 - .04)),
      ventilo: new THREE.Vector3(vg.position.x, vg.position.y, vg.position.z + .02), coffre: new THREE.Vector3(cx[2] - .06, .1, -.12),
      porte: new THREE.Vector3(xr + .02, .15, (pz0 + pz1) / 2), portail: new THREE.Vector3(.65, .08, zc + .03), recepteur: new THREE.Vector3(-.61, .16, .27), toit: new THREE.Vector3(0, Hm + .45, -.2) } };
  [0, 1, 2].forEach(i => out.lumiere(i, 0)); out.ventilo(0, 0); out.coffre(0); out.porte(0); out.portail(0); out.recepteur(0);
  return out;
}

// =========================================================================== TÉLÉPHONE HD + APPLI « MA MAISON »
const TUILES = [['Lumières', 'lampe'], ['Ventilation', 'ventilo'], ['Coffre-fort', 'coffre'], ['Porte', 'porte'], ['Portail', 'portail'], ['Nuit', 'lune']];
const TL = { x0: .06, y0: .2, cw: .44, ch: .235, gx: .04, gy: .025 }; // grille des tuiles (fractions de l'écran)
const tuileRect = (i, w, h) => { const c = i % 2, r = Math.floor(i / 2); return [w * (TL.x0 + c * (TL.cw + TL.gx)), h * (TL.y0 + r * (TL.ch + TL.gy)), w * TL.cw, h * TL.ch]; };

function icone(g, nom, x, y, s, coul, t, on) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.strokeStyle = coul; g.fillStyle = coul; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
  if (nom === 'lampe') { g.beginPath(); g.arc(0, -10, 30, Math.PI * .8, Math.PI * .2); g.lineTo(12, 28); g.lineTo(-12, 28); g.closePath(); if (on) g.fill(); else g.stroke();
    g.fillRect(-12, 32, 24, 7); g.fillRect(-8, 42, 16, 6);
    if (on) for (let i = 0; i < 5; i++) { const a = -Math.PI * .95 + i * Math.PI * .225; g.beginPath(); g.moveTo(Math.cos(a) * 40, -10 + Math.sin(a) * 40); g.lineTo(Math.cos(a) * 52, -10 + Math.sin(a) * 52); g.stroke(); } }
  if (nom === 'ventilo') { g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke(); g.save(); g.rotate(on ? t * 9 : 0);
    for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.ellipse(0, -18, 10, 20, .4, 0, TAU); g.fill(); } g.restore(); g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); }
  if (nom === 'coffre') { g.strokeRect(-38, -38, 76, 76); g.beginPath(); g.arc(6, 0, 16, 0, TAU); g.stroke();
    g.save(); g.translate(6, 0); g.rotate(on ? 2.2 : 0); g.fillRect(-3, -16, 6, 12); g.restore(); g.fillRect(-30, -20, 7, 40); }
  if (nom === 'porte') { g.strokeRect(-28, -42, 56, 84); if (on) { g.beginPath(); g.moveTo(-28, -42); g.lineTo(10, -30); g.lineTo(10, 52); g.lineTo(-28, 42); g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(16, 2, 5, 0, TAU); g.fill(); } }
  if (nom === 'portail') { g.fillRect(-46, -36, 8, 74); g.fillRect(38, -36, 8, 74); const dx = on ? -26 : 0;
    g.save(); g.beginPath(); g.rect(-38, -40, 76, 80); g.clip(); for (let i = 0; i < 5; i++) g.fillRect(-34 + i * 16 + dx, -22, 6, 50); g.fillRect(-36 + dx, -24, 74, 6); g.fillRect(-36 + dx, 18, 74, 6); g.restore(); }
  if (nom === 'lune') { g.beginPath(); g.arc(0, 0, 34, .9, TAU - .9 + .0001, false); g.arc(18, -12, 26, TAU - 1.25, 1.25 + .0001, true); g.closePath(); g.fill();
    [[30, -34, 5], [38, 10, 4]].forEach(([a, b, r]) => { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }); }
  g.restore();
}

export function ecranMaison(g, w, h, t, o = {}) {
  const on = o.on || []; const F = 'Inter, system-ui, sans-serif';
  g.fillStyle = hex(PAL.ecran); g.fillRect(0, 0, w, h);
  // barre d'état + en-tête
  g.fillStyle = rgba(PAL.clair, .7); g.font = `600 22px ${F}`; g.fillText('●●●', w * .07, h * .04); g.fillRect(w * .78, h * .022, w * .12, h * .022);
  g.fillStyle = hex(PAL.clair); g.font = `800 44px ${F}`; g.fillText('Ma maison', w * .07, h * .12);
  g.fillStyle = hex(PAL.vif); g.beginPath(); g.arc(w * .88, h * .105, 12, 0, TAU); g.fill();
  g.fillStyle = rgba(PAL.trait, .9); g.font = `600 22px ${F}`; g.fillText('connectée', w * .07, h * .165);
  TUILES.forEach(([label, ic], i) => { const [x, y, cw, ch] = tuileRect(i, w, h); const k = clamp(on[i] ?? 0);
    g.fillStyle = k > .5 ? hex(PAL.accent) : rgba(PAL.trait, .18); rrect(g, x, y, cw, ch, 22); g.fill();
    if (k > .5) { g.strokeStyle = rgba(PAL.accentClair, .9); g.lineWidth = 4; rrect(g, x + 2, y + 2, cw - 4, ch - 4, 20); g.stroke(); }
    const coul = k > .5 ? hex(PAL.ecran) : hex(PAL.clair);
    icone(g, ic, x + cw / 2, y + ch * .4, cw * .55, coul, t, k > .5);
    g.fillStyle = coul; g.font = `700 ${label.length > 9 ? 23 : 26}px ${F}`; const tw = g.measureText(label).width; g.fillText(label, x + (cw - tw) / 2, y + ch * .86);
    if (i === 0) for (let p = 0; p < 3; p++) { g.fillStyle = p < (o.pieces ?? 0) ? hex(PAL.ecran) : rgba(PAL.clair, .35); g.beginPath(); g.arc(x + cw * .82 - p * 20, y + 22, 7, 0, TAU); g.fill(); } });
  // onde du doigt
  if (o.tap != null && o.tapK > 0 && o.tapK < 1) { const [x, y, cw, ch] = tuileRect(o.tap, w, h); const u = o.tapK;
    g.strokeStyle = `rgba(255,255,255,${(1 - u) * .9})`; g.lineWidth = 8; g.beginPath(); g.arc(x + cw / 2, y + ch * .45, 20 + u * 90, 0, TAU); g.stroke();
    g.fillStyle = `rgba(255,255,255,${(1 - u) * .35})`; g.beginPath(); g.arc(x + cw / 2, y + ch * .45, 30, 0, TAU); g.fill(); }
  g.fillStyle = rgba(PAL.trait, .5); rrect(g, w * .32, h * .965, w * .36, h * .012, 4); g.fill();
}

export function telephone(o = {}) {
  const root = group(o.parent, o.x ?? 0, o.y ?? 0, o.z ?? 0); if (o.echelle) root.scale.setScalar(o.echelle);
  const PW = .078, PH = .158;
  mesh(box(PW, PH, .01), mat(o.couleur ?? 0x26302b, { metalness: .3, roughness: .4 }), 0, 0, 0, root);
  const tex = canvasTex(360, 740); const sw = PW - .007, sh = PH - .01;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = .0056; root.add(scr); scr.castShadow = false;
  const draw = (t, opts = {}) => { ecranMaison(tex.userData.ctx, 360, 740, t, opts); tex.needsUpdate = true; }; draw(0);
  /** Centre de la tuile i en coordonnées LOCALES du téléphone (sur l'écran, légèrement devant). */
  const tuile = (i, dz = .004) => { const [x, y, cw, ch] = tuileRect(i, 1, 1); return new THREE.Vector3((x + cw / 2 - .5) * sw, (.5 - (y + ch * .45)) * sh, .0056 + dz); };
  return { root, tex, draw, tuile, ecran: scr };
}
