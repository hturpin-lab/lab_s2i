// STI2D · T4 « Nos projets : ça bouge ! » — 45 s (5 min) · 30 s (3 min) · 15 s (90 s)
// Les projets RÉELS du lycée : la maison domotique pilotée au smartphone, puis l'arène des robots.
// Découpage (ronde de correctifs 1 : tout le sujet tient dans les 15 premières secondes) :
//   0 –  8    DOMOTIQUE condensée : téléphone → lumières pièce par pièce, ventilation, coffre-fort, porte, portail ; « Ça marche ! »
//   8 – 15    ARÈNE (plan d'ensemble) : les 3 robots bougent déjà, avec leurs étiquettes                ← coupe 90 s (15 s)
//  15 – 23    robot de course : 1er essai → sortie de piste, correction du code, 2e essai → « Record ! »
//  23 – 30    robot démineur : détecte l'objet suspect, le saisit, le dépose dans le bac → « Mission réussie ! »  ← coupe 3 min (30 s)
//  30 – 37    robot sumo : duel, poussée, l'un sort du cercle ; fair-play
//  37 – 45,6  retour à la maison : le coffre-fort… et ses samoussas ; mode nuit, tout s'éteint, « Bonne nuit ! »
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, easeOut, easeIn, v3, vlerp, toW, mat, mesh, box, group, makeStage, camShots, camDrift, glow, noShadow, canvasTex,
} from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { salle } from '../kit/env.js';
import { table, robot, portable, ecranCode, plante } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { maisonCoupe, telephone } from '../kit/extra/t4p_maison.js';
import { arene, telecommande } from '../kit/extra/t4p_arene.js';
import { fusionner } from '../kit/extra/t4p_fusion.js';

// intégrale d'une rampe lissée (vitesse 0 → 1 en `a` s) : donne une distance
const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
const T_ARENE = 8, T_RETOUR = 37;
// commandes envoyées par le téléphone : [instant du « tap », tuile de l'appli, cible]
const EV = [[.45, 0, 'l0'], [.85, 0, 'l1'], [1.25, 0, 'l2'], [2.3, 1, 'ventilo'], [3.0, 2, 'coffre'], [4.4, 3, 'porte'], [5.3, 4, 'portail'], [36.95, 2, 'coffre'], [40.2, 5, 'nuit']];
const VOL = .4; // durée du trajet du signal téléphone → maison
const arr = (i) => EV[i][0] + VOL;
// course : instants clés
const C = { t1: 15.2, v1: 1.25, t2: 19.0, v2: 1.3 };
/** Pastille à taille d'écran constante (texte ≥ 40 px à 1080p) : à appeler juste après montrer(). */
const PX = (p, cam, hpx = 135) => { const s = p.sprite; if (!s.visible) return; const d = cam.position.distanceTo(s.position); s.scale.multiplyScalar(hpx / 1080 * 2 * d * Math.tan(cam.fov * Math.PI / 360) / s.userData.base[1]); };

export default {
  id: 'T4',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [12, 26], ombre: { aire: 3.2, cible: [0, .6, -.4] } }));
    const { scene } = ctx; const S = ctx.S;
    S.salle = salle(scene, { fenetreX: 2.3 }); plante({ parent: scene, x: 3.9, z: -2.6 });

    // =========================================================== PARTIE 1 : la maison domotique
    const Z1 = S.Z1 = group(scene);
    table({ parent: Z1, x: -.1, z: -.25, w: 2.3, d: 1.55, h: .76 });
    S.M = maisonCoupe({ parent: Z1, x: -.1, y: .8, z: -.3 });
    S.tel = telephone({ parent: scene, echelle: 1.6 });
    // élèves : A pilote au téléphone (devant à gauche), C à côté d'elle, B derrière à droite
    S.A = eleve({ parent: scene, peau: 'fonce', cheveux: 'noir', coiffure: 'queue', fille: true, haut: PAL.habits[4], bas: PAL.pantalons[1], chaussures: PAL.clair });
    S.B = eleve({ parent: scene, peau: 'dore', cheveux: 'brunFonce', coiffure: 'court', lunettes: true, haut: PAL.habits[2], bas: PAL.pantalons[0], chaussures: PAL.clair });
    S.C = eleve({ parent: scene, peau: 'clair', cheveux: 'chatain', coiffure: 'carre', fille: true, manchesCourtes: true, haut: PAL.habits[1], bas: PAL.pantalons[2], chaussures: PAL.vif });
    const versMaison = (x, z) => Math.atan2(-.1 - x, -.45 - z);
    S.base = { A: { x: -.6, z: 1.0 }, B: { x: 1.5, z: -1.15 }, C: { x: -1.4, z: .92 } };
    for (const k of ['A', 'B', 'C']) S.base[k].ry = versMaison(S.base[k].x, S.base[k].z);
    S.meet1 = v3(-1.0, 1.86, 1.08);
    S.A.pose(0, S.base.A); S.A.pencher(.08); S.telRef = S.A.local(-.05, .36, .32); // repère fixe du plan « par-dessus l'épaule »
    // signal : 3 billes lumineuses (tête + traîne)
    S.sig = [0, 1, 2].map(i => glow(PAL.accentClair, [.26, .18, .12][i], scene));
    S.arrivee = eclat(scene); S.ok1 = pastille(scene, 'Ça marche !'); S.nuitP = pastille(scene, 'Bonne nuit !', { largeur: .72 });
    S.bulleC = bulle(scene, 'wifi'); S.bulleB = bulle(scene, 'exclamation'); S.eclat1 = eclat(scene);

    // =========================================================== PARTIE 2 : l'arène des robots
    const Z2 = S.Z2 = group(scene);
    const AR = S.AR = arene({ parent: Z2, z: -.35 }); const ds = AR.dessus;
    // course
    S.rc = robot({ type: 'course', parent: ds, echelle: .7 });
    S.L = AR.course.longueur;
    S.dC = .19 * S.L;                                       // distance où il rate le virage (1er essai)
    S.tC = C.t1 + S.dC / C.v1 + .25;                        // instant de la sortie de piste
    S.tF = C.t2 + S.L / C.v2 + .25;                         // instant de l'arrivée du 2e essai
    // sumo
    S.sg = robot({ type: 'sumo', parent: ds, echelle: .65 });
    S.so = robot({ type: 'sumo', parent: ds, echelle: .65, couleur: PAL.accent });
    // démineur : on cale l'objet suspect et le bac sous la pince (poses calculées une fois)
    S.dm = robot({ type: 'demineur', parent: ds, echelle: .7 });
    const DX = S.DX = 1.34, zStop = S.zStop = -.2;
    const tip = (ry, a, b) => { S.dm.root.position.set(DX, 0, zStop); S.dm.root.rotation.y = ry; S.dm.bras.epaule.rotation.x = a; S.dm.bras.coude.rotation.x = b;
      scene.updateMatrixWorld(true); return ds.worldToLocal(toW(S.dm.bras.main, 0, .06, 0)); };
    let bb = 1.6, best = 1e9; for (let b = .8; b < 2.6; b += .005) { const p = tip(Math.PI, 1.0, b); const e = Math.abs(p.y - .068); if (e < best) { best = e; bb = b; } }
    S.armG = { a: 1.0, b: bb }; const pg = tip(Math.PI, 1.0, bb);
    AR.demineur.colis.position.set(pg.x, 0, pg.z); AR.demineur.colis.rotation.y = Math.PI;
    S.colis0 = AR.demineur.colis.position.clone();
    S.armD = { a: .5, b: 1.15 }; const pd = tip(Math.PI / 2, S.armD.a, S.armD.b);
    AR.demineur.bac.position.set(pd.x, 0, pd.z); S.bacY = .012; S.dropP = pd.clone().add(v3(0, -.072, 0));
    S.sg.root.rotation.order = 'YXZ';
    // élèves de l'arène
    S.D = eleve({ parent: scene, peau: 'ebene', cheveux: 'noir', coiffure: 'afro', capuche: true, haut: PAL.habits[0], bas: PAL.pantalons[0], chaussures: PAL.clair });
    S.E = eleve({ parent: scene, peau: 'caramel', cheveux: 'brunFonce', coiffure: 'chignon', fille: true, manchesCourtes: true, haut: PAL.habits[6], bas: PAL.pantalons[4], chaussures: PAL.clair });
    S.F = eleve({ parent: scene, peau: 'beige', cheveux: 'brun', coiffure: 'frange', bande: PAL.accent, haut: PAL.habits[5], bas: PAL.pantalons[3], chaussures: PAL.clair });
    S.G = eleve({ parent: scene, peau: 'brun', cheveux: 'noir', coiffure: 'tresses', fille: true, lunettes: true, haut: PAL.habits[3], bas: PAL.pantalons[2], chaussures: PAL.vif });
    S.base2 = { D: { x: -.8, z: -1.66, ry: .1 }, E: { x: .05, z: -1.72, ry: .18 }, F: { x: .82, z: -1.72, ry: -.2 }, G: { x: 2.3, z: -.62, ry: -Math.PI / 2 + .25 } };
    S.pc = portable({ parent: ds, x: -.78, z: -1.0, ry: Math.PI - .1, ecran: ecranCode });
    S.tele = telecommande({ parent: scene });
    S.oups = pastille(scene, 'Oups !', { ok: false, largeur: .62 });
    S.record = pastille(scene, 'Record !', { largeur: .66 });
    S.gagne = pastille(scene, 'Gagné !', { largeur: .62 });
    S.mission = pastille(scene, 'Mission réussie !', { largeur: .95 });
    S.bulleD = bulle(scene, 'code'); S.bulleX = bulle(scene, 'exclamation', { taille: .4 }); S.bulleE = bulle(scene, 'question', { taille: .42 });
    S.choc = eclat(scene); S.eclat2 = eclat(scene); S.eclat3 = eclat(scene);

    // budget perf : les robots ne projettent pas d'ombre (≈ 100 appels de dessin en moins) → ombre de contact peinte
    const ombreT = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(.6, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    [[S.rc, .26, .4], [S.sg, .3, .32], [S.so, .3, .32], [S.dm, .32, .42]].forEach(([r, w, l]) => { noShadow(r.root);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: ombreT, transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.y = .004; r.root.add(o); });
    noShadow(AR.demineur.colis); noShadow(AR.demineur.bac);
    [S.rc, S.sg, S.so, S.dm].forEach(r => fusionner(r.corps, [r.bras?.epaule]));
    // ombres des élèves : seulement les gros volumes (buste, jambes, tête) — les petits détails n'en projettent pas
    for (const k of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) S[k].root.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < .12) o.castShadow = false; } });
    // têtes : cheveux, oreilles, nez fusionnés (les yeux, sourcils et bouche restent animés)
    for (const k of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) { const el = S[k]; fusionner(el.head, [...el.eyes.flat(), ...el.brows, el.mouth]); }
    fusionner(S.salle.root); fusionner(AR.root, [S.rc.root, S.sg.root, S.so.root, S.dm.root, AR.demineur.colis, S.pc.root]);

    // =========================================================== plans de caméra
    const A0 = S.base.A, f = v3(Math.sin(A0.ry), 0, Math.cos(A0.ry)), r = v3(-Math.cos(A0.ry), 0, Math.sin(A0.ry)); // avant / droite de A
    const ots = v3(A0.x, 0, A0.z).addScaledVector(f, -.62).addScaledVector(r, .3);
    const otsL = v3(A0.x, 0, A0.z).addScaledVector(f, 1.3);
    S.plans = {
      p1a: { pos: [.55, 2.45, 4.6], look: [-.3, 1.1, -.35] }, p1b: { pos: [.45, 2.4, 4.35], look: [-.3, 1.1, -.35] },
      ots: { pos: [ots.x, 1.66, ots.z], look: [otsL.x, .98, otsL.z] }, ots2: { pos: [ots.x + .05, 1.62, ots.z - .06], look: [otsL.x, .98, otsL.z] },
      jar: { pos: [1.35, 2.2, 4.25], look: [-.2, 1.05, -.3] }, jar2: { pos: [1.15, 2.15, 4.0], look: [-.25, 1.06, -.3] },
      cf: { pos: [.55, 1.22, .62], look: [.22, .86, -.5] }, cf2: { pos: [.48, 1.16, .5], look: [.22, .86, -.5] },
      nuit: { pos: [.6, 2.6, 4.75], look: [-.3, 1.08, -.35] }, nuit2: { pos: [.35, 2.85, 5.1], look: [-.3, 1.05, -.35] },
      ar0: { pos: [.4, 2.75, 4.45], look: [.15, .95, -.9], fov: 34 }, ar1: { pos: [.35, 2.68, 4.2], look: [.15, .96, -.9], fov: 34 },
      co: { pos: [-.3, 2.45, 3.1], look: [-.55, .98, -1.0], fov: 34 }, co2: { pos: [-.38, 2.4, 2.9], look: [-.55, 1.0, -1.0], fov: 34 },
      su: { pos: [.4, 2.45, 3.2], look: [.36, 1.08, -1.0], fov: 32 }, su2: { pos: [.36, 2.42, 3.0], look: [.36, 1.1, -1.0], fov: 32 },
      de: { pos: [.55, 2.35, 2.3], look: [1.5, 1.0, -.95], fov: 34 }, de2: { pos: [.65, 2.3, 2.15], look: [1.5, 1.02, -.95], fov: 34 },
    };

    // =========================================================== texte
    const O = S.O = {};
    ctx.ov.standard('Nos projets : <em>ça bouge</em> !');
    for (const [k, txt, st] of [['lum', 'Éclairage', 'accent'], ['ven', 'Ventilation', 'accent'], ['cof', 'Coffre-fort', 'accent'], ['por', 'Porte', 'accent'], ['pta', 'Portail', 'accent'],
      ['dom', 'Maison domotique', ''], ['nui', 'Mode nuit', 'sombre'], ['course', 'Robot de course', 'accent'], ['sumo', 'Robot sumo', 'accent'], ['demi', 'Robot démineur', 'accent']]) O[k] = ctx.ov.etiquette(txt, st);
  },

  update(t, ctx) {
    const S = ctx.S, camera = ctx.camera, { O, M } = S;
    const zone2 = t >= T_ARENE && t < T_RETOUR;
    S.Z1.visible = !zone2; S.tel.root.visible = !zone2; for (const k of ['A', 'B', 'C']) S[k].root.visible = !zone2;
    S.Z2.visible = zone2; for (const k of ['D', 'E', 'F', 'G']) S[k].root.visible = zone2; S.tele.root.visible = zone2;
    S.sig.forEach(s => { s.visible = false; });
    // les sprites de l'autre partie restent cachés (montrer() ne les touche que quand on l'appelle)
    const spr = (o) => o.sprite ? [o.sprite] : [o.fond, o.icone];
    const p1 = [S.arrivee, S.ok1, S.nuitP, S.bulleC, S.bulleB, S.eclat1], p2 = [S.oups, S.record, S.gagne, S.mission, S.bulleD, S.bulleX, S.bulleE, S.choc, S.eclat2, S.eclat3];
    (zone2 ? p1 : p2).forEach(o => spr(o).forEach(x => { x.visible = false; }));

    if (!zone2) this.maison(t, ctx); else this.robots(t, ctx);

    // étiquettes : E(étiquette, point, [[t0, t1], …]) — fenêtres qui ne se chevauchent pas ; texte 30 px × 1,4 = 42 px
    const E = (it, p, f, o = {}) => { let k = 0, e = 1; for (const [t0, t1] of f) { const w = pulse(t, t0, t0 + .3, t1 - .3, t1); if (w > k) { k = w; e = .8 + .2 * backOut(prog(t, t0, t0 + .4)); } }
      return it.suivre(p, camera, k, { ...o, ech: 1.4 * e }); };
    const W = (p) => toW(M.root, p.x, p.y, p.z);
    if (!zone2) {
      E(O.dom, W(M.points.toit).add(v3(0, .08, 0)), [[.25, 2.05]]);
      E(O.ven, W(M.points.ventilo).add(v3(-.02, .14, .1)), [[3.4, 4.15]]);
      E(O.cof, W(M.points.coffre).add(v3(0, .16, 0)), [[4.15, 4.95]]);
      E(O.por, W(M.points.porte).add(v3(.05, .2, 0)), [[4.95, 5.75]]);
      E(O.pta, W(M.points.portail).add(v3(-.1, .15, 0)), [[5.75, 6.5]]);
      E(O.nui, W(M.points.toit).add(v3(0, .08, 0)), [[40.4, 41.75]]);
      [O.lum, O.course, O.sumo, O.demi].forEach(o => o.voir(0));
    } else {
      [O.dom, O.lum, O.ven, O.cof, O.por, O.pta, O.nui].forEach(o => o.voir(0));
      const ds = S.AR.dessus;
      const cc = S.AR.course.centre, cs = S.AR.sumo.centre, cd = S.AR.demineur.centre;
      E(O.course, toW(ds, cc.x, .3, cc.z), [[8.4, 14.75]]);
      E(O.sumo, toW(ds, cs.x, .42, cs.z), [[8.8, 14.75]]);
      E(O.demi, toW(ds, cd.x + .05, .55, cd.z), [[9.2, 14.75]]);
    }
    ctx.ov.intro(t);
  },

  // ================================================================ LA MAISON (0 – 8 s, puis 37 – 45,6 s)
  maison(t, ctx) {
    const S = ctx.S, camera = ctx.camera, { A, B, C: Cc, M, tel, plans } = S;
    const retour = t >= T_RETOUR, nuit = arr(8);       // mode nuit : 40,6 s
    const off = (i) => retour ? 1 - sstep(nuit + .2 + (2 - i) * .25, nuit + .45 + (2 - i) * .25, t) : 1;
    // ---------------- états de la maison
    const piece = [0, 1, 2].map(i => (retour ? 1 : sstep(arr(i), arr(i) + .2, t)) * off(i));
    piece.forEach((k, i) => M.lumiere(i, k * (1 + .04 * Math.sin(t * 7 + i))));
    const vent = retour ? 15 * (t - 30) - 15 * rampe(t - (nuit + .1), 1.1) : 15 * rampe(t - arr(3), 1.0);
    const ventK = retour ? 1 - sstep(nuit + .1, nuit + 1, t) : sstep(arr(3), arr(3) + .5, t);
    M.ventilo(vent, ventK);
    const deverr = retour ? sstep(arr(7) - .02, arr(7) + .05, t) * (1 - sstep(nuit + .5, nuit + .55, t)) : sstep(arr(4) - .02, arr(4) + .05, t);
    M.coffre(deverr, retour ? sstep(37.45, 38.2, t) * (1 - sstep(nuit + .05, nuit + .6, t)) : sstep(arr(4) + .15, arr(4) + .8, t));
    M.porte(retour ? 0 : sstep(arr(5) + .05, arr(5) + .7, t));
    const ptl = retour ? 0 : sstep(arr(6) + .05, arr(6) + 1.0, t);
    M.portail(ptl, retour ? 0 : pulse(t, arr(6), arr(6) + .05, arr(6) + 1.0, arr(6) + 1.1) * (Math.sin(t * 16) > 0 ? 1 : .15));
    let rec = 0; EV.forEach((e, i) => { rec += pulse(t, arr(i) - .03, arr(i) + .02, arr(i) + .2, arr(i) + .35); }); M.recepteur(clamp(rec + .25));
    const sombre = retour ? sstep(nuit + .2, nuit + 1.4, t) : 0;
    ctx.hemi.intensity = lerp(1.55, 1.05, sombre); ctx.sun.intensity = lerp(2.4, 1.55, sombre);

    // ---------------- élèves
    const joie = pulse(t, 6.6, 6.9, 7.8, 8.1);
    const hf = pulse(t, 6.75, 7.05, 7.35, 7.75);
    const rire = pulse(t, 38.9, 39.2, 40.0, 40.4);
    const houseC = toW(M.root, 0, .25, -.2);
    // A : tient le téléphone, tape les commandes
    const bA = S.base.A; A.pose(t, bA); A.tournerVers(S.meet1, hf * .8); A.pencher(.08 - .06 * joie);
    const tel0 = A.local(-.05, .36, .32), oeil = A.local(0, .74, .06);
    tel.root.position.copy(tel0); tel.root.lookAt(oeil); tel.root.rotateX(-.08);
    let wTap = 0, tuile = 0;
    EV.forEach(([tt, ti]) => { const w = pulse(t, tt - .3, tt - .1, tt + .1, tt + .3); if (w > wTap) { wTap = w; tuile = ti; } });
    const doigt = toW(tel.root, tel.tuile(tuile).x, tel.tuile(tuile).y, .03 - .028 * wTap);
    const p1 = toW(tel.root, .052, -.07, -.004), p2 = toW(tel.root, -.052, -.07, -.004), epD = A.local(-.25, .45, 0);
    const tient = p1.distanceTo(epD) < p2.distanceTo(epD) ? p1 : p2, autre = tient === p1 ? p2 : p1;
    const etire = pulse(t, 41.6, 42.0, 43.4, 44.0);
    const lacher = clamp(hf + sstep(41.5, 41.8, t) * (1 - sstep(43.6, 43.9, t)));
    A.main('d', tient, 1 - lacher).main('g', autre, 1 - lacher).pointer('g', doigt, wTap * (1 - lacher));
    A.topeLa('g', S.meet1.clone().add(v3(.035, 0, 0)), hf);
    A.poing('g', etire, 1.12).poing('d', etire, 1.08);
    A.regarder(tel.root.position, (1 - lacher) * (.55 + .45 * wTap)).regarder(houseC, pulse(t, .7, 1.0, 1.6, 1.9) + pulse(t, 4.6, 4.9, 6.2, 6.5) + pulse(t, 41.0, 41.3, 41.6, 41.9)).regarder(S.meet1, hf);
    A.sauter(Math.sin(prog(t, 7.1, 7.6) * Math.PI)); A.sourire(Math.max(joie, .35 * sstep(1, 2.5, t), retour ? .4 : 0));
    if (etire > 0) A.regarder(A.local(0, 1.4, .5), etire);
    A.fin();
    if (lacher > .01) { const m = A.mainW('d'); tel.root.position.lerp(m.clone().add(v3(0, .05, 0)), lacher); }
    // écran du téléphone
    const on = [Math.max(...piece) > .5 ? 1 : 0, ventK > .5 ? 1 : 0, deverr > .5 ? 1 : 0, !retour && t > arr(5) ? 1 : 0, !retour && t > arr(6) ? 1 : 0, pulse(t, EV[8][0], EV[8][0] + .1, 43.0, 43.1)];
    let tapI = null, tapK = 0; EV.forEach(([tt, ti]) => { if (t >= tt && t < tt + .45) { tapI = ti; tapK = prog(t, tt, tt + .45); } });
    tel.draw(t, { on, tap: tapI, tapK, pieces: piece.filter(k => k > .5).length });

    // C : à côté de A, tope-là ; rit des samoussas et de l'étirement
    const bC = S.base.C; Cc.pose(t, bC); Cc.tournerVers(S.meet1, hf * .8); Cc.pencher(.1);
    Cc.hanche('d', 1 - joie).pointer('g', toW(M.root, -.4, .3, -.3), pulse(t, .9, 1.2, 1.8, 2.2)).topeLa('d', S.meet1.clone().add(v3(-.035, 0, 0)), hf);
    Cc.poing('g', pulse(t, 7.3, 7.5, 7.9, 8.1));
    Cc.regarder(houseC).regarder(toW(M.root, .3, .1, -.2), pulse(t, 38.9, 39.2, 40.0, 40.4)).regarder(S.meet1, hf).regarder(A.tete(), pulse(t, 42.0, 42.3, 44.4, 45));
    if (t > 42.1) Cc.hocher(t, pulse(t, 42.1, 42.3, 43.6, 44.2), 2.6);
    if (rire > 0) Cc.hocher(t, rire, 3);
    Cc.sauter(Math.sin(prog(t, 7.1, 7.6) * Math.PI) * .8); Cc.sourire(Math.max(joie, rire, pulse(t, 42, 42.3, 44.4, 45))).fin();
    // B : derrière la maison, côté porte
    const bB = S.base.B; B.pose(t, bB); B.pencher(.12);
    B.pointer('g', toW(M.root, -.45, .3, -.4), pulse(t, 2.5, 2.8, 3.4, 3.7)).pointer('d', toW(M.root, .7, .2, .2), pulse(t, 4.8, 5.1, 6.0, 6.3));
    if (joie > 0) B.applaudir(t, joie);
    B.main('g', B.local(.12, .5, .2), rire); // main sur la bouche : « des samoussas ! »
    B.regarder(houseC).regarder(toW(M.root, .3, .1, -.2), rire).regarder(toW(M.root, .8, .2, .3), pulse(t, 4.6, 4.9, 6.3, 6.6));
    if (rire > 0) B.hocher(t, rire, 3);
    B.sourire(Math.max(joie, rire, .3)).fin();

    // ---------------- caméra
    camShots(camera, t, [[0, plans.p1a], [2.0, plans.p1b], [2.05, plans.ots], [3.3, plans.ots2], [3.35, plans.jar], [8, plans.jar2],
      [T_RETOUR, plans.cf], [38.85, plans.cf2], [38.9, plans.nuit], [46, plans.nuit2]]);
    camDrift(camera, t, .015);

    // ---------------- signaux téléphone → maison (après la caméra)
    const cible = { l0: M.points.lampe[0], l1: M.points.lampe[1], l2: M.points.lampe[2], ventilo: M.points.ventilo, coffre: M.points.coffre, porte: M.points.porte, portail: M.points.portail, nuit: M.points.toit };
    for (const [tt, , c] of EV) { if (t < tt + .05 || t > tt + VOL + .05) continue;
      const a = tel.root.position.clone(), b = toW(M.root, cible[c].x, cible[c].y, cible[c].z); const m = a.clone().lerp(b, .5); m.y = Math.max(a.y, b.y) + .45;
      S.sig.forEach((s, i) => { const u = clamp(prog(t, tt + .05, tt + .05 + VOL) - i * .07); const q = (1 - u);
        s.position.set(q * q * a.x + 2 * q * u * m.x + u * u * b.x, q * q * a.y + 2 * q * u * m.y + u * u * b.y, q * q * a.z + 2 * q * u * m.z + u * u * b.z);
        s.visible = true; s.material.opacity = (u > 0 && u < 1) ? (1 - i * .28) : 0; }); }
    for (const [tt, , c] of EV) if (t > tt + VOL && t < tt + VOL + .45 && !(t > 2.05 && t < 3.35)) S.arrivee.jouer(t, tt + VOL, toW(M.root, cible[c].x, cible[c].y, cible[c].z), .45, .4);
    S.bulleC.montrer(t, .3, 2.0, Cc.tete(), camera, { dx: -.3 });
    S.bulleB.montrer(t, 38.95, 40.3, B.tete(), camera, { dx: -.32, dy: .3 });
    S.ok1.montrer(t, 6.6, 7.95, toW(M.root, .2, .62, -.2), camera, { dx: 0, dy: .05 }); PX(S.ok1, camera);
    S.eclat1.jouer(t, 7.1, S.meet1, .7);
    S.nuitP.montrer(t, 41.8, 44.7, toW(M.root, 0, .62, -.2), camera, { dx: 0, dy: .05 }); PX(S.nuitP, camera);
  },

  // ================================================================ L'ARÈNE (8 – 37 s)
  robots(t, ctx) {
    const S = ctx.S, camera = ctx.camera, { D, E, F, G, AR, plans } = S; const ds = AR.dessus;
    ctx.hemi.intensity = 1.55; ctx.sun.intensity = 2.4;
    const vue = t < 15 ? 0 : t < 23 ? 1 : t < 30 ? 2 : 3; // 0 ensemble · 1 course · 2 démineur · 3 sumo

    // ---------------- robot de course
    const R = S.rc, L = S.L, crs = AR.course;
    let d, off = null, vit = 0;
    if (t < 15) { d = .95 * rampe(t - 8.1, .6); vit = sstep(8.1, 8.4, t); }
    else if (t < C.t1) { d = 0; }
    else if (t < S.tC) { d = C.v1 * rampe(t - C.t1, .5); vit = sstep(C.t1, C.t1 + .3, t); }
    else if (t < 18.9) { const back = sstep(17.5, 18.0, t), back2 = sstep(18.0, 18.8, t);
      const x = clamp(t - S.tC, 0, .7); const glisse = C.v1 * (x - x * x / 1.4); off = { s: glisse * (1 - back), spin: 2.4 * easeOut(prog(t, S.tC, S.tC + .9)) * (1 - back) };
      d = lerp(S.dC, 0, back2); vit = .5 * pulse(t, 17.5, 17.7, 18.6, 18.8); }
    else if (t < S.tF) { d = L + C.v2 * rampe(t - C.t2, .5); vit = sstep(C.t2, C.t2 + .3, t); }
    else { const x = clamp(t - S.tF, 0, 1); d = 2 * L + C.v2 * (x - x * x / 2); vit = 1 - x; }
    const e = crs.en(d / L), e2 = crs.en((d + .05) / L);
    let pos = e.p.clone(), cap = e2.cap;
    if (off) { const ec = crs.en(S.dC / L); pos = ec.p.clone().addScaledVector(ec.tg, off.s); cap = ec.cap + off.spin; }
    R.root.position.set(pos.x, 0, pos.z); R.root.rotation.y = cap; R.rouler(d + (off ? off.s * 3 : 0)); R.osciller(t, vit);
    const perdu = pulse(t, S.tC, S.tC + .1, 17.4, 17.6), gagne = sstep(S.tF, S.tF + .1, t);
    if (perdu > .2) R.led(.5 + .5 * Math.sin(t * 14), COMMUN.rouge); else if (gagne > .2) R.led(1, COMMUN.vertLed); else R.led(Math.sin(TAU * t * 3) > 0 ? .9 : .3, PAL.accent);
    const rcW = toW(R.root, 0, .12, 0);
    { const fmt = (s) => { s = Math.max(0, s); const cs = Math.floor(s * 100); return `0:${String(Math.floor(cs / 100)).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };
      if (t < 15) crs.chrono(fmt(t - 8.1), 'Tour libre'); else if (t < C.t1) crs.chrono(fmt(0), 'Essai 1'); else if (t < S.tC) crs.chrono(fmt(t - C.t1), 'Essai 1');
      else if (t < 18.9) crs.chrono(fmt(S.tC - C.t1), 'Hors piste !'); else if (t < S.tF) crs.chrono(fmt(t - C.t2), 'Essai 2');
      else crs.chrono(fmt(S.tF - C.t2), 'Record !', Math.sin(t * 8) > -.3 ? 1 : 0); }

    // ---------------- sumo (duel indécis dans le plan d'ensemble, vrai combat à 30 s)
    const cS = AR.sumo.centre, hD = AR.sumo.hDohyo;
    let xg, xo, chute = 0, victoire = 0, pousse = 0, ledS;
    if (t < 15) { const go = 8.6; const ch = sstep(go, go + .4, t); const m = .05 * Math.sin((t - go - .4) * 2.6) * sstep(go + .4, go + .7, t);
      xg = lerp(cS.x - .25, cS.x - .145, ch) + m; xo = lerp(cS.x + .25, cS.x + .145, ch) + m; pousse = sstep(go, go + .2, t); ledS = [1, COMMUN.vertLed]; }
    else if (t < 30) { xg = cS.x - .25; xo = cS.x + .25; ledS = [.5, PAL.accent]; }
    else { const go = 30.7; const ch = sstep(go, go + .4, t);
      const m = .04 * Math.sin((t - go - .4) * 3.3) * pulse(t, go + .4, go + .7, 32.4, 32.7) - .33 * sstep(32.6, 33.4, t);
      xg = lerp(cS.x - .25, cS.x - .145, ch) + (t > go + .4 ? m : 0); xo = lerp(cS.x + .25, cS.x + .145, ch) + (t > go + .4 ? Math.max(m, -.2) : 0);
      chute = prog(t, 33.25, 33.65); victoire = TAU * easeOut(prog(t, 34.0, 35.1)); pousse = pulse(t, go, go + .2, 33.4, 33.6);
      const dc = t < go ? (Math.floor((t - 30) * 2.4) % 2 === 0 ? 1 : .2) : 1; ledS = [dc, t < go ? PAL.accent : COMMUN.vertLed]; }
    S.sg.root.position.set(xg - .06 * sstep(33.4, 34.0, t) * (t >= 30 ? 1 : 0), hD * (1 - easeIn(chute)), cS.z); S.sg.root.rotation.set(-Math.sin(chute * Math.PI) * .45, Math.PI / 2, 0);
    S.so.root.position.set(xo, hD, cS.z); S.so.root.rotation.set(0, -Math.PI / 2 + victoire, 0);
    S.sg.rouler(t * 3 * pousse + xg * 2); S.so.rouler(-t * 3 * pousse - xo * 2);
    S.sg.osciller(t, .5 + 2 * pousse); S.so.osciller(t + .3, .5 + 2 * pousse);
    S.sg.led(t >= 33.4 ? .4 + .4 * Math.sin(t * 12) : ledS[0], t >= 33.4 ? COMMUN.rouge : ledS[1]); S.so.led(ledS[0], ledS[1]);

    // ---------------- démineur
    const dm = S.dm, DX = S.DX, col = AR.demineur.colis;
    const repos = { a: .45, b: 1.05 }, porte = { a: .25, b: 1.0 };
    let zD = .62, ry = Math.PI, a = repos.a, b = repos.b, pinceK = .5, roule = 0, tenu = 0, lache = 0;
    if (t < 15) { const u = .5 - .5 * Math.cos((t - 8.2) * .95) ; zD = .62 - .42 * (t > 8.2 ? u : 0); roule = .62 - zD;
      a = repos.a + .25 * Math.sin((t - 8) * 1.7); b = repos.b + .35 * Math.sin((t - 8) * 1.3 + 1); pinceK = .5 + .5 * Math.sin(t * 3); }
    else if (t >= 23) {
      const avance = sstep(23.0, 24.3, t); zD = lerp(.62, S.zStop, avance);
      const tourne = sstep(26.3, 27.0, t); ry = Math.PI - tourne * Math.PI / 2; roule = (.62 - zD) + tourne * .25;
      const baisse = pulse(t, 24.4, 25.2, 25.6, 26.3);
      a = lerp(repos.a, S.armG.a, baisse); b = lerp(repos.b, S.armG.b, baisse);
      if (t > 25.6) { const lv = sstep(25.6, 26.3, t); a = lerp(S.armG.a, porte.a, lv); b = lerp(S.armG.b, porte.b, lv); }
      if (t > 27.0) { const vb = sstep(27.0, 27.5, t); a = lerp(porte.a, S.armD.a, vb); b = lerp(porte.b, S.armD.b, vb); }
      if (t > 27.75) { const rv = sstep(28.0, 28.7, t); a = lerp(S.armD.a, repos.a, rv); b = lerp(S.armD.b, repos.b, rv); }
      pinceK = t < 25.25 ? lerp(.5, 1, sstep(24.6, 25.1, t)) : t < 27.55 ? lerp(1, .22, sstep(25.25, 25.55, t)) : lerp(.22, 1, sstep(27.55, 27.7, t));
      tenu = t >= 25.5 && t < 27.6 ? 1 : 0; lache = t >= 27.6 ? 1 : 0; }
    dm.root.position.set(DX, 0, zD); dm.root.rotation.y = ry; dm.rouler(roule);
    dm.osciller(t, t < 15 ? .6 : pulse(t, 23, 23.2, 24.1, 24.3) + pulse(t, 26.3, 26.5, 26.8, 27) * .6);
    dm.bras.epaule.rotation.x = a; dm.bras.coude.rotation.x = b; dm.pince(pinceK);
    const succes = t >= 23 ? sstep(27.9, 28.0, t) : 0, alerte = pulse(t, 23.6, 23.8, 27.85, 27.95);
    dm.led(succes > .5 ? 1 : alerte > .5 ? (Math.sin(t * 10) > 0 ? 1 : .3) : .8, succes > .5 ? COMMUN.vertLed : alerte > .5 ? PAL.accent : 0x4f9dff);
    dm.ondes(t, pulse(t, 23.5, 23.8, 24.6, 25.0));
    if (tenu) { const tipL = ds.worldToLocal(toW(dm.bras.main, 0, .06, 0)); col.position.copy(tipL.add(v3(0, -.072, 0))); col.rotation.y = ry; }
    else if (lache) { const u = easeIn(prog(t, 27.6, 27.9)); const p0 = S.dropP; col.position.set(p0.x, lerp(p0.y, S.bacY, u), p0.z); col.rotation.y = Math.PI / 2 + u * .3; }
    else { col.position.copy(S.colis0); col.rotation.y = Math.PI; }
    AR.demineur.colisLed((1 - succes) * (Math.sin(t * 9) > 0 ? 1 : .25));

    // ---------------- élèves
    const recordJ = pulse(t, S.tF + .1, S.tF + .4, 22.6, 23.1), missionJ = pulse(t, 28.0, 28.3, 29.7, 30.1);
    const sumoW = toW(ds, cS.x, .1, cS.z), dmW = toW(S.dm.root, 0, .25, 0);
    const regarde = (el, w0) => { el.regarder(w0); if (vue === 1) el.regarder(rcW, .9); if (vue === 2) el.regarder(dmW, .9); if (vue === 3) el.regarder(sumoW, .9); return el; };
    // D : la course
    // pour le plan démineur (23 – 30 s) et le plan sumo (30 – 37 s), le public se regroupe derrière l'action filmée
    const place = (k) => (vue === 2 ? { D: { x: .9, z: -1.72, ry: .15 }, E: { x: 1.52, z: -1.75, ry: -.05 }, F: { x: 2.12, z: -1.62, ry: -.3 } }[k] : null) || (vue === 3 && k === 'G' ? { x: 1.5, z: -1.72, ry: -.3 } : null) || S.base2[k];
    const bD = place('D'); D.pose(t, bD); D.pencher(.14);
    const tapeD = Math.max(pulse(t, 8, 8.1, 8.9, 9.2), pulse(t, 16.1, 16.4, 17.2, 17.5));
    D.taper(S.pc, t * 1.3, tapeD);
    const tete = pulse(t, S.tC + .15, S.tC + .4, 16.2, 16.5);
    D.main('d', D.local(-.17, .64, .14), tete).main('g', D.local(.17, .64, .14), tete);
    D.pointer('d', rcW, pulse(t, 9.4, 9.7, 10.6, 11) + pulse(t, 18.9, 19.1, 19.5, 19.8));
    D.poing('d', recordJ).poing('g', recordJ, .9).applaudir(t, missionJ);
    regarde(D, rcW); D.regarder(S.pc.ecranCentre(), tapeD);
    D.sauter(Math.sin(prog(t, S.tF + .2, S.tF + .7) * Math.PI)); D.sourire(Math.max(recordJ, missionJ, .3)).fin();
    // E : sumo vert ; rit de la sortie de piste ; perd, applaudit (fair-play)
    const encE = Math.max(pulse(t, 9.0, 9.3, 14.6, 15), pulse(t, 30.9, 31.2, 33.1, 33.4)), aieE = pulse(t, 33.5, 33.8, 34.3, 34.6), bravo = pulse(t, 34.5, 34.8, 36.6, 37);
    const bE = place('E'); E.pose(t, bE); E.pencher(.12 + .08 * encE);
    E.poing('d', encE * (.5 + .5 * Math.abs(Math.sin(t * 5))), .8).hanche('g', 1 - Math.max(aieE, bravo, missionJ));
    E.main('d', E.local(-.17, .64, .14), aieE).main('g', E.local(.17, .64, .14), aieE).applaudir(t, bravo + missionJ);
    regarde(E, sumoW); E.regarder(F.tete(), bravo * .6);
    const rit = pulse(t, S.tC + .3, S.tC + .5, 17.0, 17.4); if (rit > 0) E.hocher(t, rit, 3.2);
    E.sourire(Math.max(rit, bravo, missionJ, .25)).fin();
    // F : sumo orange, il gagne
    const bF = place('F'); F.pose(t, bF); F.pencher(.12 + .08 * encE);
    const joieF = pulse(t, 33.6, 33.9, 35.6, 36.2);
    F.poing('g', encE * (.5 + .5 * Math.abs(Math.sin(t * 5 + 1))), .8).poing('d', joieF).poing('g', joieF, .95);
    F.applaudir(t, recordJ * .8 + missionJ);
    regarde(F, sumoW); F.regarder(E.tete(), pulse(t, 35.4, 35.7, 36.6, 37));
    F.sauter(Math.sin(prog(t, 33.7, 34.2) * Math.PI)); F.sourire(Math.max(joieF, recordJ, missionJ, .3)).fin();
    // G : pilote le démineur à la radiocommande
    const bG = place('G'); G.pose(t, bG); G.pencher(.16);
    S.tele.root.position.copy(G.local(0, .3, .3)); G.spine.getWorldQuaternion(S.tele.root.quaternion); S.tele.root.rotateY(Math.PI); S.tele.root.rotateX(.5);
    const manche = .012 * Math.sin(t * 6) * (pulse(t, 8.2, 8.4, 14.6, 15) + pulse(t, 23, 23.2, 27.6, 27.9));
    const saluG = pulse(t, 9.3, 9.6, 10.8, 11.2);
    G.main('d', G.local(-.085, .3 + manche, .3), 1 - Math.max(missionJ, saluG)).main('g', G.local(.085, .3 - manche, .3)).poing('d', missionJ).saluer('d', t, saluG);
    G.regarder(dmW); G.sauter(Math.sin(prog(t, 28.1, 28.6) * Math.PI)); G.sourire(Math.max(missionJ, .3)).fin();
    S.pc.draw(t, { avance: .5 + .03 * (t - 8), erreur: pulse(t, S.tC, S.tC + .2, 16.9, 17.1), ok: sstep(17.0, 17.4, t) }, ecranCode);

    // ---------------- caméra
    camShots(camera, t, [[T_ARENE, plans.ar0], [15, plans.ar1], [15.0001, plans.co], [23, plans.co2], [23.0001, plans.de], [30, plans.de2], [30.0001, plans.su], [T_RETOUR, plans.su2]]);
    camDrift(camera, t, .015);

    // ---------------- bulles, pastilles, éclats
    S.oups.montrer(t, S.tC + .25, 17.4, rcW, camera, { dx: .15, dy: .3 }); PX(S.oups, camera);
    S.bulleD.montrer(t, 16.1, 17.4, D.tete(), camera, { dx: .32, dy: .28 });
    S.record.montrer(t, S.tF + .05, 22.95, rcW, camera, { dx: 0, dy: .3 }); PX(S.record, camera);
    S.eclat2.jouer(t, S.tF, rcW, .6);
    S.bulleX.montrer(t, 23.7, 24.9, toW(col, 0, .08, 0), camera, { dx: 0, dy: .25 });
    S.mission.montrer(t, 28.0, 30.25, toW(S.dm.root, 0, .3, 0), camera, { dx: -.15, dy: .15 }); PX(S.mission, camera);
    S.eclat3.jouer(t, 27.9, toW(AR.demineur.bac, 0, .15, 0), .5);
    S.choc.jouer(t, 31.08, toW(ds, cS.x, hD + .12, cS.z), .55);
    S.gagne.montrer(t, 33.7, 36.95, toW(S.so.root, 0, .1, 0), camera, { dx: 0, dy: .32 }); PX(S.gagne, camera);
    S.bulleE.montrer(t, 33.5, 34.5, E.tete(), camera, { dx: -.3, dy: .3 });
  },
};
