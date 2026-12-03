// STI2D · T1 « Tu aimes voir tes idées prendre forme ? » — 20 s (5 min) · 15 s (3 min) · 10 s (90 s)
// Une maquette de ville durable se construit sous les yeux de deux élèves.
//   0 –  5 s  les bâtiments poussent sur leur plan (l'idée prend forme) ; une élève montre où construire
//   3 –  8 s  panneaux solaires qui se posent, éolienne qui s'élève et démarre (plan rapproché)
//   8 – 10 s  les fenêtres et les objets connectés s'allument ; les élèves exultent        ← coupe 90 s
//  10 – 15 s  la ville vit : voiture électrique, drone, données qui circulent              ← coupe 3 min
//  15 – 20 s  tombée du jour : tout brille, la caméra s'élève
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, bounce, v3, toW, mat, matGlow, mesh, box, cyl, group, makeStage, camShots, camDrift, glow, prng, noShadow, canvasTex } from '../kit/core.js';
import { PAL, hex, rgba } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { batiment, panneauPV, eolienne, arbre, voiture, drone } from '../kit/props.js';
import { eleve, casting } from '../kit/characters.js';
import { bulle, eclat, ICONES } from '../kit/bubbles.js';

const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
const H0 = .62;   // hauteur du dessus de la maquette
const RR = 1.07;  // rayon de la route circulaire

/** Dessus de la maquette : herbe, route circulaire, plans des bâtiments tracés au sol. */
function texSol(plans) {
  return canvasTex(1024, 1024, (g, w) => {
    const k = w / 3.4, c = w / 2; // 3,4 m de côté
    g.fillStyle = hex(PAL.vif); g.fillRect(0, 0, w, w);
    const R = prng(4); for (let i = 0; i < 260; i++) { g.fillStyle = rgba(i % 2 ? PAL.primaire : PAL.clair, .1); g.beginPath(); g.arc(R() * w, R() * w, 6 + R() * 16, 0, TAU); g.fill(); }
    g.strokeStyle = '#34423a'; g.lineWidth = .2 * k; g.beginPath(); g.arc(c, c, RR * k, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.setLineDash([18, 16]); g.beginPath(); g.arc(c, c, RR * k, 0, TAU); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#dfe9df'; g.beginPath(); g.arc(c - .05 * k, c + .0 * k, .78 * k, 0, TAU); g.fill(); // place centrale
    g.strokeStyle = rgba(PAL.primaire, .8); g.lineWidth = 3; g.setLineDash([10, 8]);
    plans.forEach(([x, z, ww, dd]) => g.strokeRect(c + (x - ww / 2 - .04) * k, c + (z - dd / 2 - .04) * k, (ww + .08) * k, (dd + .08) * k)); g.setLineDash([]);
  });
}

export default {
  id: 'T1',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [12, 26], ombre: { aire: 3.6, cible: [0, .6, 0] }, soleil: [3.5, 7, 4.5] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 11 });

    // ---- la maquette : socle rond + dessus dessiné
    const B = [ // [x, z, w, d, h, toit, couleur, t0 (instant où il pousse)]
      [-.3, -.25, .46, .46, 1.0, 'vert', 0xffffff, .5],
      [.32, -.42, .44, .4, .72, 'plat', PAL.clair, 1.1],
      [-.6, .3, .42, .36, .5, 'plat', PAL.trait, 1.7],
      [.12, .34, .34, .3, .3, 'pente', 0xffffff, 2.3],
      [.58, .16, .32, .34, .44, 'vert', PAL.clair, 2.8],
      [-.12, -.72, .3, .26, .36, 'pente', PAL.trait, 3.3],
    ];
    const maq = S.maq = group(scene, 0, 0, 0);
    mesh(cyl(1.62, 1.5, H0 - .04, 40), mat(PAL.plateau, { flatShading: false, roughness: .7 }), 0, (H0 - .04) / 2, 0, maq);
    mesh(cyl(1.66, 1.66, .04, 40), mat(PAL.accent, { flatShading: false, roughness: .6 }), 0, H0 - .02, 0, maq);
    const top = mesh(new THREE.CircleGeometry(1.64, 48), new THREE.MeshStandardMaterial({ map: texSol(B), roughness: .9 }), 0, H0 + .002, 0, maq); top.rotation.x = -Math.PI / 2; top.castShadow = false;
    // la texture carrée de 3,4 m est plaquée sur le disque : on recale les UV
    const uv = top.geometry.attributes.uv, pp = top.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + pp.getX(i) / 3.4, .5 + pp.getY(i) / 3.4);
    const sol = S.sol = group(maq, 0, H0, 0); // repère « sol de la ville »

    // ---- bâtiments
    S.bat = B.map(([x, z, w, d, h, toit, couleur, t0], i) => ({ ...batiment({ parent: sol, x, z, w, d, h, toit, couleur, seed: i + 2 }), t0, x, z }));
    // ---- solaire : sur deux toits + un champ au sol
    S.pv = [
      { p: panneauPV({ parent: S.bat[1].toit, y: .04, cols: 2, rangs: 1, pw: .19, ph: .3, incl: .28, pied: false }), t0: 3.4, h: .9 },
      { p: panneauPV({ parent: S.bat[2].toit, y: .04, cols: 2, rangs: 1, pw: .18, ph: .26, incl: .28, pied: false }), t0: 3.9, h: .9 },
      { p: panneauPV({ parent: sol, x: -1.2, z: .62, ry: .5, cols: 3, rangs: 1, pw: .2, ph: .32, incl: .6, echelle: 1 }), t0: 4.4, h: 1.2 },
    ];
    // ---- éolienne
    S.eol = eolienne({ parent: sol, x: 1.26, z: -.62, ry: -.5, h: 1.25, pale: .5 });
    // ---- arbres (dont palmiers : on est à La Réunion)
    S.arbres = [[-1.36, -.3, 'palmier', .5], [-1.05, .95, 'rond', .34], [1.3, .55, 'palmier', .56], [.95, 1.05, 'rond', .3], [.2, 1.36, 'rond', .32], [-.45, 1.3, 'palmier', .44], [.7, -1.22, 'rond', .34], [-.9, -1.05, 'rond', .36], [-.02, .02, 'rond', .26]]
      .map(([x, z, type, h], i) => ({ a: arbre({ parent: sol, x, z, type, h }), t0: 1.2 + i * .42 }));
    // ---- lampadaires connectés le long de la route
    S.lamp = [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU + .5; const g = group(sol, Math.cos(a) * (RR + .17), 0, Math.sin(a) * (RR + .17));
      mesh(cyl(.012, .016, .34, 5), mat(PAL.neutre), 0, .17, 0, g).castShadow = false; const m = matGlow(0xffe2a0, 0x8a8f96); mesh(box(.07, .025, .07), m, 0, .35, 0, g).castShadow = false;
      const h = glow(0xffe2a0, .34, g); h.position.y = .35; return { g, m, h, a }; });
    // ---- voiture électrique + drone
    S.auto = voiture({ parent: sol, l: .26, couleur: PAL.accent });
    S.drone = drone({ parent: sol, envergure: .3, couleur: PAL.accent, echelle: .8 });
    // ---- liens de données : du haut de chaque bâtiment vers la tour (antenne) + impulsions
    const hub = S.hub = v3(S.bat[0].x, S.bat[0].h + .26, S.bat[0].z);
    const toit0 = S.bat[0].toit; // l'antenne est fixée au toit de la tour : elle pousse avec elle
    mesh(cyl(.008, .012, .22, 5), mat(PAL.neutre), 0, .15, 0, toit0).castShadow = false;
    S.hubM = matGlow(PAL.accent, 0x6b7a70); mesh(new THREE.SphereGeometry(.03, 8, 6), S.hubM, 0, .26, 0, toit0).castShadow = false;
    S.hubH = glow(PAL.accent, .5, toit0); S.hubH.position.set(0, .26, 0);
    const cibles = [...S.bat.slice(1).map(b => v3(b.x, b.h + .12, b.z)), v3(1.26, .5, -.62), v3(-1.2, .3, .62)];
    S.liens = cibles.map((c, i) => { const mid = c.clone().lerp(hub, .5); mid.y = Math.max(c.y, hub.y) + .35;
      const courbe = new THREE.QuadraticBezierCurve3(c, mid, hub);
      const ligne = new THREE.Line(new THREE.BufferGeometry().setFromPoints(courbe.getPoints(24)), new THREE.LineBasicMaterial({ color: PAL.accentClair, transparent: true, opacity: 0 })); sol.add(ligne);
      const bille = glow(PAL.accentClair, .16, sol); return { courbe, ligne, bille, i }; });
    // icônes « connecté » au-dessus de trois points
    const wifiT = canvasTex(256, 256, g => { g.fillStyle = hex(PAL.clair); g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.fill(); ICONES.wifi(g); });
    S.wifi = [[S.bat[1], .5], [S.bat[2], .45], [S.bat[4], .5]].map(([b, dy], i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wifiT, transparent: true, depthTest: false, opacity: 0 })); s.renderOrder = 9;
      s.position.set(b.x, b.h + dy, b.z); sol.add(s); return { s, t0: 8.1 + i * .3 }; });

    // ---- deux élèves derrière la maquette
    S.F = eleve({ parent: scene, ...casting(4) });
    S.G = eleve({ parent: scene, ...casting(5) });
    S.base = { F: { x: -1.98, z: -.8, ry: 1.12 }, G: { x: 2.3, z: -.1, ry: -1.6 } }; // correctif R1 : F sortie de derrière la tour, G loin des pales
    S.bulleF = bulle(scene, 'ampoule', { taille: .62 }); S.eclat = eclat(scene);

    // ---- caméra : large → rapproché énergie → large qui tourne → plongée
    S.plans = {
      a0: { pos: [-1.5, 2.9, 7.2], look: [0, .62, -.1] }, a1: { pos: [-1.0, 2.75, 6.3], look: [0, .66, -.1] },
      e0: { pos: [3.2, 2.5, 4.3], look: [.5, .78, -.3] }, e1: { pos: [3.6, 2.45, 3.8], look: [.55, .82, -.3] },
      l0: { pos: [1.2, 2.8, 6.4], look: [0, .64, -.1] }, l1: { pos: [-.5, 2.9, 6.4], look: [0, .64, -.1] },
      n0: { pos: [-1.3, 4.5, 6.6], look: [0, .6, -.3] }, n1: { pos: [-1.9, 4.8, 6.3], look: [0, .6, -.3] },
    };

    // ---- texte
    const O = S.O = {};
    ctx.ov.standard('Tu aimes voir tes idées <em>prendre forme</em> ?');
    O.sol = ctx.ov.etiquette('Énergie solaire', 'accent'); O.eol = ctx.ov.etiquette('Éolien', 'accent'); O.con = ctx.ov.etiquette('Objets connectés', 'accent'); O.mob = ctx.ov.etiquette('Mobilité électrique', 'accent');
    Object.values(O).forEach(e => e.css({ fontSize: '40px', padding: '10px 26px' })); // lisibilité à 5 m
  },

  update(t, ctx) {
    const S = ctx.S, { F, G, plans, O } = S; const camera = ctx.camera;
    const nuit = sstep(15, 17.5, t); // tombée du jour
    ctx.hemi.intensity = lerp(1.55, .75, nuit); ctx.sun.intensity = lerp(2.4, 1.0, nuit); ctx.sun.color.setHex(0xfff1dc).lerp(new THREE.Color(0xffb37a), nuit);

    // ---- bâtiments qui poussent, fenêtres qui s'allument
    const allume = sstep(8.0, 9.4, t);
    S.bat.forEach((b, i) => { const k = pop(t, b.t0, .75); b.root.visible = k > .001; b.root.scale.set(lerp(.7, 1, clamp(k)), Math.max(.001, k), lerp(.7, 1, clamp(k)));
      b.allumer(clamp(sstep(8 + i * .18, 8.5 + i * .18, t)) * (.55 + .45 * nuit) * (1 + .06 * Math.sin(t * 3 + i))); });
    S.arbres.forEach(q => { const k = pop(t, q.t0, .5); q.a.root.visible = k > .001; q.a.root.scale.setScalar(Math.max(.001, k)); q.a.root.rotation.z = Math.sin(t * 1.3 + q.t0 * 5) * .03; });
    // ---- panneaux solaires : tombent du ciel et se posent
    S.pv.forEach((q, i) => { const u = prog(t, q.t0, q.t0 + .7); const r = q.p.root; r.visible = u > 0; r.position.y = (r.userData.y0 ??= r.position.y) + (1 - sstep(0, .55, u)) * q.h + bounce(prog(u, .55, 1)) * .05;
      q.p.reflet(pulse(t, q.t0 + .5, q.t0 + .8, q.t0 + 1.3, q.t0 + 2) * .8 + .25 * (.5 + .5 * Math.sin(t * 1.5 + i)) * sstep(q.t0 + 1, q.t0 + 2, t)); });
    // ---- éolienne : s'élève puis démarre
    const ke = pop(t, 5.3, .8); S.eol.root.visible = ke > .001; S.eol.root.scale.setScalar(Math.max(.001, ke)); S.eol.tourner(-4.2 * rampe(t - 6.1, 2.2));
    // ---- lampadaires, antenne, liens de données
    S.lamp.forEach((l, i) => { const k = pop(t, 6.6 + i * .22, .4); l.g.visible = k > .001; l.g.scale.setScalar(Math.max(.001, k)); const on = sstep(8.3 + i * .15, 8.7 + i * .15, t) * (.5 + .5 * nuit); l.m.userData.set(on); l.h.material.opacity = on * .8; });
    S.hubM.userData.set(allume * (.7 + .3 * Math.sin(t * 6))); S.hubH.material.opacity = allume * (.45 + .25 * Math.sin(t * 6));
    S.liens.forEach(l => { l.ligne.material.opacity = allume * .55; const u = ((t * .6 + l.i * .23) % 1); l.bille.position.copy(l.courbe.getPoint(u)); l.bille.material.opacity = allume * Math.sin(u * Math.PI); });
    S.wifi.forEach(w => { const k = pop(t, w.t0, .45); w.s.material.opacity = clamp(k * 2) * (1 - sstep(13.5, 14.5, t) * .0); w.s.scale.setScalar(.26 * k * (1 + .05 * Math.sin(t * 5 + w.t0))); });
    // ---- voiture électrique sur la route, drone au-dessus
    const ka = pop(t, 9.6, .5); const aa = .3 + .55 * rampe(t - 10, 1.2); S.auto.root.visible = ka > .001; S.auto.root.scale.setScalar(Math.max(.001, ka));
    S.auto.root.position.set(Math.cos(aa) * RR, .0, Math.sin(aa) * RR); S.auto.root.rotation.y = -aa - Math.PI / 2; S.auto.rouler(.55 * rampe(t - 10, 1.2) * RR); S.auto.phares(.4 + .6 * nuit);
    const kd = sstep(10.6, 12, t); const ad = 2.4 - (t - 10.6) * .5; S.drone.root.visible = kd > 0;
    S.drone.root.position.set(Math.cos(ad) * 1.25, lerp(.2, 1.42, kd) + Math.sin(t * 2.2) * .04, Math.sin(ad) * 1.0); S.drone.root.rotation.set(.12, -ad, 0); S.drone.helices(t * 40);

    // ---- élèves
    const centre = toW(S.sol, -.1, .5, 0); const joie = pulse(t, 8.7, 9.2, 10.6, 11.4) + pulse(t, 17.2, 17.8, 30, 31);
    const cibleBat = (i) => toW(S.sol, S.bat[i].x, S.bat[i].h * .7, S.bat[i].z);
    F.pose(t, S.base.F); F.pencher(.1);
    F.pointer('d', cibleBat(0), pulse(t, .1, .5, 1.6, 2.1)).pointer('d', cibleBat(2), pulse(t, 1.5, 1.9, 2.7, 3.2)).pointer('g', toW(S.sol, .1, 1.3, -.2), pulse(t, 11, 11.6, 13.4, 14));
    F.hanche('g', 1 - clamp(joie + pulse(t, 10.8, 11.4, 13.6, 14.2))).poing('d', joie).poing('g', pulse(t, 17.2, 17.8, 30, 31), .92);
    F.regarder(centre).regarder(toW(S.sol, 1.26, 1.3, -.62), pulse(t, 5.4, 6, 7.6, 8.2)).regarder(S.drone.root.getWorldPosition(v3()), pulse(t, 10.8, 11.4, 14, 14.8));
    F.sauter(Math.sin(prog(t, 9.0, 9.5) * Math.PI)); F.sourire(clamp(joie + sstep(3, 5, t) * .4)).fin();
    G.pose(t, S.base.G); G.pencher(.12);
    G.pointer('g', toW(S.sol, .32, .9, -.42), pulse(t, 3.2, 3.7, 4.8, 5.3)).pointer('d', toW(S.sol, 1.2, 1.2, -.62), pulse(t, 5.6, 6.1, 7.4, 7.9));
    G.poing('g', joie).poing('d', pulse(t, 17.2, 17.8, 30, 31), .92); if (t > 1.8 && t < 3) G.hocher(t, pulse(t, 1.8, 2, 2.7, 3));
    G.regarder(centre).regarder(toW(S.sol, 1.26, 1.3, -.62), pulse(t, 5.4, 6, 7.6, 8.2)).regarder(toW(S.auto.root), pulse(t, 11.5, 12.2, 14.4, 15));
    G.sauter(Math.sin(prog(t, 9.1, 9.6) * Math.PI)); G.sourire(clamp(joie + sstep(3, 5, t) * .4)).fin();

    // ---- caméra
    camShots(camera, t, [[0, plans.a0], [4.6, plans.a1], [5.5, plans.e0], [8.0, plans.e1], [9.0, plans.l0], [14.6, plans.l1], [16, plans.n0], [21, plans.n1]]);
    camDrift(camera, t, .02);

    // ---- bulles, étiquettes, texte
    S.bulleF.montrer(t, .25, 2.4, F.tete(), camera, { dx: -.34, dy: .55 });
    S.eclat.jouer(t, 9.0, toW(S.sol, S.hub.x, S.hub.y, S.hub.z), 1.3, .7);
    const E = (it, p, t0, t1, o) => it.suivre(p, camera, pulse(t, t0, t0 + .35, t1 - .35, t1), { ech: .7 + .3 * backOut(prog(t, t0, t0 + .4)), ...o });
    E(O.sol, toW(S.sol, .32, S.bat[1].h + .28, -.42), 3.9, 7.9);
    E(O.eol, toW(S.sol, 1.26, 1.95, -.62), 6.0, 9.2);
    E(O.con, toW(S.sol, S.hub.x, S.hub.y + .2, S.hub.z), 9.2, 13.2);
    E(O.mob, toW(S.auto.root, 0, .2, 0), 11.2, 14.6, { dy: -16 });
    ctx.ov.intro(t);
  },
};
