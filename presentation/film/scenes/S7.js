// SI · S7 « Où ça mène ? » — 35 s (5 min) · 20 s (3 min) · 15 s (90 s)
// Après le bac : une grande carte électronique posée au sol. Les pistes s'allument depuis la pastille « BAC » et mènent
// aux poursuites d'études (cartes de texte nettes au-dessus de chaque composant). Trois élèves et le robot suiveur
// partent chacun sur leur piste.
// Découpage (chaque coupe tombe sur un moment « fini ») :
//   0 –  7 s  plan large : les pistes s'allument une à une, les 6 composants s'éclairent, leurs cartes apparaissent
//   7 – 13,6  départ : chacun suit sa piste (plan qui suit le groupe) ; Léa hésite à l'embranchement « prépa ? »
//  13,6 – 15  retour au plan large : tout le monde est arrivé, joie                       ← coupe 90 s (15 s)
//  15 – 20    Léa continue : CPGE → écoles d'ingénieurs (plan rapproché), poing levé     ← coupe 3 min (20 s)
//  20 – 35    tour de la carte au ras des pistes (cartes lisibles en grand), puis plongée finale, tout brille
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, easeOut, v3, toW,
  mat, matBasic, matGlow, mesh, box, cyl, group, canvasTex, glow, noShadow, prng, makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN, hex, rgba } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { robot } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';

const Y = .08;            // dessus de la carte électronique
const V = 1.5;            // vitesse de marche (m/s)
// intégrale d'une rampe lissée (distance parcourue, vitesse 0 → 1 en a secondes)
const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
const lerpAngle = (a, b, u) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * u; };

// ---------------------------------------------------------------- tracés (x, z) — routage « circuit imprimé » à 45°
const TRONC = [[-5.0, 0.6], [-3.6, 0.6], [-3.0, 0.6], [-2.4, 0.6], [-1.6, 0.6], [1.0, 0.6]];
const BR = {
  cpge: [[-3.6, 0.6], [-3.6, -0.6], [-2.6, -1.6]],
  ecoles: [[-2.6, -1.6], [-1.8, -2.4], [1.0, -2.4]],
  insa: [[-3.0, 0.6], [-3.0, 0.3], [-1.8, -0.9], [0.2, -0.9]],
  esiroi: [[-2.4, 0.6], [-2.4, 0.5], [-1.9, 0.0], [3.4, 0.0]],
  but: [[1.0, 0.6], [3.2, 0.6], [3.6, 1.0]],
  licence: [[-1.6, 0.6], [-1.6, 0.8], [-1.0, 1.4], [0.6, 1.4]],
};
// fiches : texte des cartes (uniquement les formations de SCENARIO.md)
const FICHES = {
  bac: { nom: 'Ton bac', det: 'spécialité SI' },
  cpge: { nom: 'CPGE', det: 'MPSI · PCSI · PTSI · MP2I', det2: 'Saint-Denis · Saint-Pierre · Le Tampon' },
  ecoles: { nom: 'Écoles d\'ingénieurs', fort: true },
  insa: { nom: 'INSA / Polytech', det: 'post-bac' },
  esiroi: { nom: 'ESIROI', det: 'Saint-Pierre' },
  but: { nom: 'BUT : GEII, GMP' },
  licence: { nom: 'Licence', det: 'Sciences pour l\'ingénieur' },
};

/** Polyligne → { pts[], L, cum[], at(s) → {x, z, cap} } */
function chemin(pts) {
  const P = pts.map(([x, z]) => new THREE.Vector2(x, z)); const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = cum[cum.length - 1];
  const at = (s) => { s = clamp(s, 0, L); let i = 1; while (i < P.length - 1 && cum[i] < s) i++;
    const a = P[i - 1], b = P[i], u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    return { x: lerp(a.x, b.x, u), z: lerp(a.y, b.y, u), cap: Math.atan2(b.x - a.x, b.y - a.y) }; };
  return { P, cum, L, at };
}
/** Cap lissé (moyenne des tangentes autour de s) : virages arrondis pour la marche et le robot. */
function capLisse(C, s, r = .35) { let sx = 0, sz = 0; for (let k = -2; k <= 2; k++) { const c = C.at(s + k * r / 2).cap; sx += Math.sin(c); sz += Math.cos(c); } return Math.atan2(sx, sz); }
/** Ruban plat le long d'un chemin (échantillonné), pour l'allumage progressif via setDrawRange. */
function ruban(C, w, y, material, parent) {
  const n = Math.max(2, Math.ceil(C.L / .05)); const pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const s = i / n * C.L; const p = C.at(s), c = capLisse(C, s, .12);
    const nx = Math.cos(c), nz = -Math.sin(c); pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = false; m.receiveShadow = true; parent.add(m);
  m.userData.n = n; m.allumer = (u) => { const k = Math.round(clamp(u) * n); m.visible = k > 0; g.setDrawRange(0, k * 6); }; return m;
}

/** Texture de la carte électronique : fond, quadrillage, pistes décoratives, vias, sérigraphie. */
function texPCB(w, h, Lx, Lz) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = hex(PAL.primaire); g.fillRect(0, 0, w, h);
    const k = w / Lx; const R = prng(17);
    g.strokeStyle = rgba(PAL.trait, .08); g.lineWidth = 1;
    for (let x = 0; x < w; x += k * .25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += k * .25) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // pistes décoratives fines (fond)
    g.strokeStyle = rgba(PAL.vif, .35); g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 3; j++) { const d = (40 + R() * 120); const a = Math.floor(R() * 8) * Math.PI / 4; x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineTo(x, y); }
      g.stroke(); g.fillStyle = rgba(PAL.trait, .45); g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    // vias
    for (let i = 0; i < 140; i++) { g.fillStyle = rgba(PAL.trait, .3); g.beginPath(); g.arc(R() * w, R() * h, 3 + R() * 3, 0, TAU); g.fill(); }
    // bord sérigraphié
    g.strokeStyle = rgba(PAL.clair, .35); g.lineWidth = 4; g.setLineDash([24, 14]); g.strokeRect(18, 18, w - 36, h - 36); g.setLineDash([]);
  });
}

/** Composant (puce) posé sur la carte, avec pastille lumineuse et halo. */
function composant(parent, x, z, o = {}) {
  const g = group(parent, x, Y, z); const s = o.taille ?? 1;
  const pad = matGlow(PAL.accent, PAL.neutre);
  mesh(cyl(.62 * s, .62 * s, .02, 6), pad, 0, .01, 0, g).rotation.y = Math.PI / 6;
  const corps = mesh(box(.7 * s, .2, .7 * s), mat(PAL.ecran, { roughness: .5 }), 0, .12, 0, g);
  const dessus = matGlow(PAL.accentClair, PAL.nuit2); mesh(box(.42 * s, .02, .42 * s), dessus, 0, .23, 0, g).castShadow = false;
  const pinT = canvasTex(64, 16, (c, w, h) => { c.fillStyle = hex(PAL.metal); for (let i = 0; i < 6; i++) c.fillRect(4 + i * 10, 0, 6, h); });
  const pm = new THREE.MeshStandardMaterial({ map: pinT, transparent: true, metalness: .5, roughness: .4 });
  [0, 1].forEach(i => { const p = mesh(box(.86 * s, .05, .46 * s), pm, 0, .05, 0, g); p.rotation.y = i * Math.PI / 2; p.castShadow = false; });
  const h = glow(PAL.accent, 2.2 * s, g); h.position.y = .3;
  noShadow(g); corps.castShadow = true;
  return { g, allumer: (k) => { pad.userData.set(k); dessus.userData.set(k * .8); h.material.opacity = k * .55; }, haut: toW.bind(null, g, 0, .3, 0) };
}

export default {
  id: 'S7',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [16, 34], ombre: { aire: 6.5, cible: [-.6, 0, -.4] }, soleil: [2.5, 9, 6] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 16 });

    // ---- la carte électronique
    const LX = 11.6, LZ = 5.9, CX = -.8, CZ = -.5;
    S.carte = group(scene);
    mesh(box(LX + .14, .06, LZ + .14), mat(PAL.meubleFonce), CX, .03, CZ, S.carte);
    const dessus = mesh(new THREE.PlaneGeometry(LX, LZ), new THREE.MeshStandardMaterial({ map: texPCB(1024, Math.round(1024 * LZ / LX), LX, LZ), roughness: .8 }), CX, Y - .019, CZ, S.carte);
    dessus.rotation.x = -Math.PI / 2; dessus.castShadow = false;

    // ---- pistes : base sombre + piste allumée (ruban progressif) + lueur large
    const base = mat(PAL.neutre, { roughness: .6 }), allume = matBasic(PAL.accent), lueurM = matBasic(PAL.accent, { transparent: true, opacity: .28, depthWrite: false, blending: THREE.AdditiveBlending });
    S.C = { tronc: chemin(TRONC) }; for (const k in BR) S.C[k] = chemin(BR[k]);
    S.R = {};
    for (const k in S.C) { const C = S.C[k]; const w = k === 'tronc' ? .3 : .22;
      ruban(C, w + .08, Y + .002, base, S.carte); S.R[k] = { on: ruban(C, w, Y + .006, allume, S.carte), lueur: ruban(C, w + .34, Y + .004, lueurM, S.carte) }; }
    // instants d'allumage (début) — le tronc d'abord, puis chaque branche quand le front de lumière passe son départ
    const VL = 5.2; // vitesse de la lumière (m/s)
    const tTronc = .5; const sur = (x) => tTronc + (x - TRONC[0][0]) / VL; // instant où le front passe l'abscisse x du tronc
    S.allumage = { tronc: [tTronc, S.C.tronc.L / VL], cpge: [sur(-3.8), S.C.cpge.L / VL], insa: [sur(-3.0) + .5, S.C.insa.L / VL], esiroi: [sur(-2.2) + 1.0, S.C.esiroi.L / VL],
      licence: [sur(-1.4) + 1.5, S.C.licence.L / VL], but: [sur(.2) + 1.9, S.C.but.L / VL] };
    S.allumage.ecoles = [S.allumage.cpge[0] + S.allumage.cpge[1] + 3.2, S.C.ecoles.L / VL];
    // impulsions de données qui circulent une fois la piste allumée
    S.bille = Object.keys(S.C).map((k, i) => ({ k, s: glow(PAL.accentClair, .55, scene), ph: i * .37 }));

    // ---- composants (nœuds)
    const fin = (k) => { const P = S.C[k].P; return P[P.length - 1]; };
    S.N = {
      bac: { ...composant(S.carte, -5.0, 0.6, { taille: 1.5 }), t: .35 },
      cpge: composant(S.carte, fin('cpge').x, fin('cpge').y), ecoles: composant(S.carte, fin('ecoles').x, fin('ecoles').y, { taille: 1.25 }),
      insa: composant(S.carte, fin('insa').x, fin('insa').y), esiroi: composant(S.carte, fin('esiroi').x, fin('esiroi').y),
      but: composant(S.carte, fin('but').x, fin('but').y), licence: composant(S.carte, fin('licence').x, fin('licence').y),
    };
    for (const k in S.allumage) if (S.N[k]) S.N[k].t = S.allumage[k][0] + S.allumage[k][1];

    // ---- élèves (casting différent de S4) + robot suiveur
    S.A = eleve({ parent: scene, ...casting(4) });                // Léa → CPGE → écoles d'ingénieurs
    S.B = eleve({ parent: scene, ...casting(5) });                // → BUT
    S.Cc = eleve({ parent: scene, ...casting(6) });               // → ESIROI
    S.rob = robot({ type: 'suiveur', parent: scene, echelle: 2.3 }); noShadow(S.rob.root);
    // trajets : [chemins concaténés], départs (le premier parti va le plus loin : personne ne se rattrape)
    const concat = (...ks) => { const pts = []; ks.forEach(([k, a, b]) => { const P = k === 'tronc' ? TRONC : BR[k]; P.slice(a ?? 0, b).forEach(p => { const l = pts[pts.length - 1]; if (!l || l[0] !== p[0] || l[1] !== p[1]) pts.push(p); }); }); return chemin(pts); };
    S.T = {
      B: { C: concat(['tronc'], ['but']), legs: [[7.4, null]], dep: [-4.7, 0.95] },
      Cc: { C: concat(['tronc', 0, 4], ['esiroi']), legs: [[8.0, null]], dep: [-5.1, .2] },
      rob: { C: concat(['tronc', 0, 3], ['insa']), legs: [[8.7, null]] },
      A: { C: concat(['tronc', 0, 2], ['cpge'], ['ecoles']), legs: [[9.2, 1.0], [10.9, null]], dep: [-5.4, .85] },
    };
    // A : 1er trajet jusqu'à l'embranchement (1,0 m après le départ du tronc), pause, puis CPGE ; 2e étape (écoles) à 15,2 s
    const T = S.T; const dCpge = T.A.C.L - S.C.ecoles.L;
    T.A.legs = [[8.7, 1.2], [10.4, dCpge - 1.2], [15.3, S.C.ecoles.L]];
    T.B.legs = [[7.0, T.B.C.L]]; T.Cc.legs = [[7.5, T.Cc.C.L]]; T.rob.legs = [[8.1, T.rob.C.L]];
    for (const k in T) { const q = T[k]; q.v = q.v ?? V; q.arr = q.legs.map(([t0, d]) => t0 + d / q.v + .3); }
    // les élèves démarrent un peu décalés du centre de la pastille « BAC » : on les y amène en douceur sur le 1er mètre
    S.bulles = { q: bulle(scene, 'question'), i: bulle(scene, 'ampoule') };
    S.ok = pastille(scene, 'J\'y suis !', { largeur: 1.25 }); S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- plans de caméra
    S.plans = {
      w0: { pos: [-.95, 8.4, 9.2], look: [-1.05, -.9, -.6] }, w1: { pos: [-.95, 8.1, 8.85], look: [-1.05, -.9, -.55] },
      dep: { pos: [-1.3, 3.0, 6.2], look: [-3.6, .5, .5] }, dep2: { pos: [-.4, 3.4, 6.6], look: [-2.4, .4, .2] },
      w2: { pos: [-.85, 8.3, 9.1], look: [-1.05, -.9, -.6] }, w3: { pos: [-1.0, 8.45, 9.25], look: [-1.05, -.9, -.6] },
      ec: { pos: [-1.47, 3.75, 3.35], look: [-1.0, .62, -2.2] }, ec2: { pos: [-.24, 3.62, 3.05], look: [.0, .62, -2.5] },
      ras0: { pos: [2.2, 2.4, 4.7], look: [.6, .6, -.8] }, ras2: { pos: [-.9, 2.7, 4.7], look: [-2.6, .55, -.9] },
      fin0: { pos: [-.95, 8.8, 9.0], look: [-1.05, -.9, -.6] }, fin1: { pos: [-1.1, 9.2, 8.6], look: [-1.05, -.9, -.6] },
    };

    // ---- calque de texte : titre + cartes de formations
    ctx.ov.standard('Où ça <em>mène</em> ?', ['Après le bac', 'plein de chemins vers l\'ingénierie']); ctx.ov._std.sous.el.style.fontSize = '44px';
    if (!document.getElementById('s789-css')) { const st = document.createElement('style'); st.id = 's789-css'; st.textContent = `
      .s789-c { left: 0; top: 0; padding: 12px 26px 14px 22px; border-radius: 18px; background: var(--carte); color: var(--encre);
        border-left: 12px solid var(--accent); box-shadow: 0 10px 28px rgba(0,0,0,.38); white-space: nowrap; text-align: left; }
      .s789-c b { display: block; font-size: 46px; font-weight: 800; line-height: 1.05; letter-spacing: -.01em; }
      .s789-c span { display: block; font-size: 40px; font-weight: 650; line-height: 1.12; margin-top: 2px; color: var(--primaire); letter-spacing: -.01em; }
      .s789-c i { display: block; font-style: normal; font-size: 40px; font-weight: 700; line-height: 1.12; color: var(--encre); letter-spacing: -.01em; }
      .s789-c.fort { background: var(--accent); border-left-color: #fff; }
      .s789-c.fort span { color: var(--encre); }
`; document.head.appendChild(st); }
    S.cartes = {};
    for (const k in FICHES) { const f = FICHES[k];
      const it = ctx.ov.el(`<b>${f.nom}</b>${f.det ? `<span>${f.det}</span>` : ''}${f.det2 ? `<i>${f.det2}</i>` : ''}`, {}, 's789-c' + (f.fort ? ' fort' : ''));
      it.el.style.transformOrigin = '50% 0%'; S.cartes[k] = { it, w: 0, h: 0 }; }
    // placement des cartes en plan large (mise en page à la main, sans chevauchement) : [côté du composant, dx, dy]
    //   G = carte à gauche du composant, D = à droite, C = centrée ; dy = haut de la carte par rapport au composant
    S.large = { bac: ['C', 0, 64], cpge: ['G', -30, -200], ecoles: ['G', -10, -80], insa: ['D', 40, -118], esiroi: ['G', -40, 26], but: ['G', -40, 46], licence: ['G', -40, -48] };
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, Cc, plans, T } = S; const camera = ctx.camera;

    // ================= allumage des pistes et des composants
    for (const k in S.R) { const [t0, d] = S.allumage[k]; const u = prog(t, t0, t0 + d); S.R[k].on.allumer(u); S.R[k].lueur.allumer(u);
      S.R[k].lueur.material.opacity = .28; }
    for (const k in S.N) { const n = S.N[k]; const k1 = sstep(n.t, n.t + .35, t);
      n.allumer(k1 * (.85 + .15 * Math.sin(t * 3 + n.g.position.x)) + .9 * pulse(t, n.t, n.t + .1, n.t + .2, n.t + .7)); }
    // billes : une impulsion par piste, en boucle, une fois la piste allumée
    S.bille.forEach(b => { const [t0, d] = S.allumage[b.k]; const C = S.C[b.k]; const on = sstep(t0 + d, t0 + d + .4, t);
      const u = ((t * .45 + b.ph) % 1); const p = C.at(u * C.L); b.s.position.set(p.x, Y + .12, p.z); b.s.material.opacity = on * Math.sin(u * Math.PI) * .95; });

    // ================= caméra (d'abord : des élèves la regardent)
    plans.dep.look = [lerp(-4.2, -1.6, sstep(7.6, 13.2, t)), .6, lerp(.5, -.4, sstep(7.6, 13.2, t))];
    plans.dep2.look = plans.dep.look; plans.dep.look[1] = .95; plans.dep.pos = [plans.dep.look[0] + 2.9, 3.7, plans.dep.look[2] + 6.6]; plans.dep2.pos = [plans.dep.look[0] + 3.3, 4.0, plans.dep.look[2] + 6.9];
    camShots(camera, t, [[0, plans.w0], [6.9, plans.w1], [7.7, plans.dep], [10.5, plans.dep], [12.4, plans.dep2], [13.3, plans.w2], [15.0, plans.w3],
      [15.8, plans.ec], [20.2, plans.ec2], [20.9, plans.ras0], [27.0, plans.ras2], [28.2, plans.fin0], [36, plans.fin1]]);
    camDrift(camera, t, .02);

    // ================= trajets (distance parcourue, vitesse relative)
    const trajet = (q) => { let s = 0, vit = 0; q.legs.forEach(([t0, d]) => { const T1 = d / q.v; s += q.v * (rampe(t - t0, .45) - rampe(t - t0 - T1, .45)); vit += sstep(t0, t0 + .45, t) - sstep(t0 + T1, t0 + T1 + .45, t); }); return { s: clamp(s, 0, q.C.L), vit: clamp(vit) }; };
    const marche = (E, q, ryRepos, ryFin) => {
      const { s, vit } = trajet(q); const p = q.C.at(s); const K = E.K;
      // départ : petit décalage sur la pastille BAC, résorbé sur le premier mètre
      const off = q.dep ? 1 - sstep(0, 1.1, s) : 0; const dx = q.dep ? (q.dep[0] - q.C.P[0].x) * off : 0, dz = q.dep ? (q.dep[1] - q.C.P[0].y) * off : 0;
      E.pose(t, { x: p.x + dx, z: p.z + dz, y: Y, ry: 0 });
      const enRoute = sstep(.0, .25, s) * (1 - sstep(q.C.L - .25, q.C.L, s));
      let ry = lerpAngle(ryRepos, capLisse(q.C, s), sstep(0, .3, s));
      ry = lerpAngle(ry, ryFin, sstep(q.C.L - .4, q.C.L, s) * sstep(q.arr[q.arr.length - 1] - .2, q.arr[q.arr.length - 1] + .6, t));
      E.root.rotation.y = ry;
      const ph = s / (.62 * K) * Math.PI; const act = vit * enRoute;
      E.legs.forEach((l, i) => { const a = Math.sin(ph + i * Math.PI) * act; l.hip.rotation.x = -a * .5; l.knee.rotation.x = Math.max(0, Math.cos(ph + i * Math.PI)) * .7 * act; });
      E.root.position.y += Math.abs(Math.sin(ph)) * .02 * act;
      const sw = Math.sin(ph) * .16 * act; if (act > .01) { E.main('d', E.local(-.27, -.05, .08 + sw), act); E.main('g', E.local(.27, -.05, .08 - sw), act); }
      return { s, act, p };
    };
    const vers = (x, z) => v3(x, 1.3, z);

    // ----- A : Léa — hésite à l'embranchement (prépa ?), choisit CPGE, puis continue vers les écoles d'ingénieurs
    const [aA1, aA2, aA3] = T.A.arr;
    const mA = marche(A, T.A, -.5, .55);
    const joieA = pulse(t, aA2 - .2, aA2 + .2, 14.8, 15.3) + pulse(t, aA3 - .2, aA3 + .2, 36, 37);
    A.pointer('d', toW(S.N.cpge.g, 0, .5, 0), pulse(t, 9.8, 10.1, 10.5, 10.9)).pointer('g', toW(S.N.insa.g, 0, .5, 0), pulse(t, 7.0, 7.4, 8.3, 8.8));
    A.poing('d', pulse(t, aA2 - .1, aA2 + .3, 14.6, 15.1)).poing('d', pulse(t, aA3 - .1, aA3 + .3, 22.0, 22.6)).poing('g', pulse(t, aA3 + .1, aA3 + .5, 21.6, 22.2), .95);
    A.saluer('d', t, pulse(t, 22.8, 23.2, 33.5, 34.2) * .9);
    A.regarder(toW(S.N.cpge.g, 0, .3, 0), pulse(t, 9.5, 9.8, 10.6, 11)).regarder(toW(S.N.ecoles.g, 0, .4, 0), pulse(t, 14.6, 15, 16, 16.4)).regarder(camera.position, pulse(t, 23, 23.6, 36, 37));
    A.sauter(Math.sin(prog(t, aA2, aA2 + .5) * Math.PI)); A.sauter(Math.sin(prog(t, aA3, aA3 + .5) * Math.PI));
    A.sourire(clamp(joieA + .3)).fin();
    // ----- B : → BUT
    const aB = T.B.arr[0]; marche(B, T.B, -.3, -.35);
    const joieB = pulse(t, aB - .1, aB + .3, 36, 37);
    B.poing('g', pulse(t, aB, aB + .35, 15.6, 16.2)).saluer('d', t, pulse(t, 23.4, 23.8, 33.8, 34.4) * .9).saluer('g', t, pulse(t, 14.0, 14.3, 15.2, 15.6));
    B.regarder(camera.position, pulse(t, aB + .4, aB + .8, 36, 37)).sauter(Math.sin(prog(t, aB, aB + .5) * Math.PI)).sourire(clamp(joieB + .3)).fin();
    // ----- C : → ESIROI
    const aC = T.Cc.arr[0]; marche(Cc, T.Cc, -.6, .1);
    const joieC = pulse(t, aC - .1, aC + .3, 36, 37);
    Cc.poing('d', pulse(t, aC, aC + .35, 15.4, 16)).poing('g', pulse(t, aC + .1, aC + .45, 15.4, 16), .9).saluer('g', t, pulse(t, 24.2, 24.6, 33.2, 34) * .9);
    Cc.regarder(camera.position, pulse(t, aC + .4, aC + .8, 36, 37)).sauter(Math.sin(prog(t, aC, aC + .5) * Math.PI)).sourire(clamp(joieC + .3)).fin();
    // ----- robot suiveur → INSA / Polytech
    const R = S.rob, qR = T.rob; const tr = trajet(qR); const pr = qR.C.at(tr.s);
    R.root.position.set(pr.x, Y, pr.z); R.root.rotation.y = capLisse(qR.C, tr.s) + Math.sin(t * 9) * .05 * tr.vit; R.rouler(tr.s); R.osciller(t, tr.vit);
    R.capteurs(1, tr.vit > .1 ? 1 : 1); const okR = sstep(qR.arr[0], qR.arr[0] + .2, t);
    if (okR > .2) R.led(.6 + .4 * Math.sin(t * 6), COMMUN.vertLed); else R.led(Math.sin(TAU * t * 2) > 0 ? .9 : .25, 0x4f9dff);
    const robW = toW(R.root, 0, .3, 0);

    // ================= bulles, pastilles (après la caméra)
    S.bulles.q.montrer(t, 9.4, 10.35, A.tete(), camera, { dx: .32 });
    S.bulles.i.montrer(t, 10.2, 11.5, A.tete(), camera, { dx: .32 });
    S.ok.montrer(t, aA3 + .1, 22.4, toW(S.N.ecoles.g, 0, .3, 0), camera, { dx: 1.05, dy: .9 });
    S.eclat.jouer(t, aA3, toW(S.N.ecoles.g, 0, .6, 0), 1.6, .6);
    S.eclat2.jouer(t, qR.arr[0] - .1, robW, 1.0, .55);

    // ================= cartes de formations : ancrées au-dessus de leur composant, bornées à l'écran
    const proche = sstep(15.3, 15.7, t) * (1 - sstep(20.25, 20.6, t)); // plan rapproché écoles : seules CPGE + écoles
    for (const k in S.cartes) { const c = S.cartes[k], n = S.N[k];
      if (!c.w) { c.w = c.it.el.offsetWidth; c.h = c.it.el.offsetHeight; }
      let k1 = clamp(pop(t, n.t + .05, .5) * 1); if (k === 'bac') k1 *= 1 - sstep(7.4, 7.8, t) + sstep(13.2, 13.6, t) * (1 - sstep(15.4, 15.8, t)) + sstep(27.8, 28.4, t);
      if (proche > 0 && k !== 'cpge' && k !== 'ecoles') k1 *= 1 - proche;
      const suivi = sstep(7.5, 7.9, t) * (1 - sstep(13.0, 13.4, t)); if (k !== 'cpge') k1 *= 1 - suivi; // plan qui suit le groupe : la carte visée seule
      const r1 = sstep(20.4, 20.8, t) * (1 - sstep(23.6, 24.0, t)), r2 = sstep(23.8, 24.2, t) * (1 - sstep(27.6, 28.0, t)); // tour au ras des pistes : 2 ou 3 cartes à la fois
      if (!['ecoles', 'esiroi', 'licence'].includes(k)) k1 *= 1 - r1; if (!['cpge', 'insa'].includes(k)) k1 *= 1 - r2;
      const [x, y] = ctx.ov.projeter(toW(n.g, 0, .3, 0), camera); const [m, dx, dy] = S.large[k];
      const L = clamp(1 - sstep(7.4, 7.9, t) + sstep(13.1, 13.6, t) * (1 - sstep(15.4, 15.8, t)) + sstep(27.8, 28.4, t)); // plans larges
      const ech = 1; const lx = m === 'G' ? x - c.w + dx : m === 'D' ? x + dx : x - c.w / 2 + dx;
      let px = lerp(x - c.w / 2, lx, L), py = lerp(y + 34, y + dy, L);
      px = clamp(px, 40, 1880 - c.w); py = clamp(py, 40, 760 - c.h);
      const dedans = x > -200 && x < 2120 && y > -100 && y < 1000 ? 1 : 0;
      c.it.place(px, py); c.it.voir(k1 * dedans, { ech: ech * (.7 + .3 * backOut(prog(t, n.t + .05, n.t + .5))) });
    }

    ctx.ov.intro(t);
  },
};
