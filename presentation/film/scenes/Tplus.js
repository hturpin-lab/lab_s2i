// STI2D · T+ « Une journée en STI2D » — 30 s (5 min seulement)
// Une même salle du matin au soir : le soleil traverse la fenêtre, l'horloge tourne, un repère « journée » en haut à gauche.
// Découpage :
//   0 –  9,3  MATIN : cours en îlot. La prof explique (tableau, prototype sur la table) ; une élève lève la main, comprend
//   9,3– 10   l'horloge s'emballe, le soleil monte (le temps passe)
//  10 – 19,3  APRÈS-MIDI : projet en salle PC. CAO, code ; la prof vient aider ; bug corrigé, tope-là
//  19,3– 20   l'horloge s'emballe, le ciel se dore
//  20 – 30,6  FIN DE JOURNÉE : le prototype (ventilateur → éolienne → LED) fonctionne : « Ça marche ! », joie générale
import {
  THREE, TAU, clamp, lerp, sstep, pulse, prog, backOut, easeOut, v3, toW, group, mat, mesh, box, makeStage, camShots, camDrift,
} from '../kit/core.js';
import { PAL, COMMUN, hex } from '../kit/palette.js';
import { salle } from '../kit/env.js';
import { table, tabouret, tableau, portable, carnet, eolienne, ecranCode, ecranCAO, fondTableau, mainLevee, plante } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { horloge, fenetreJour, ventilateur, barreLED } from '../kit/extra/t4p_journee.js';
import { fusionner } from '../kit/extra/t4p_fusion.js';

const PX = (p, cam, hpx = 135) => { const s = p.sprite; if (!s.visible) return; const d = cam.position.distanceTo(s.position); s.scale.multiplyScalar(hpx / 1080 * 2 * d * Math.tan(cam.fov * Math.PI / 360) / s.userData.base[1]); };
const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
/** Heure de la journée en fonction de t (deux accélérations : 9,3–10 s et 19,3–20 s). */
const heure = (t) => t < 9.3 ? lerp(8, 9.2, t / 9.3) : t < 10 ? lerp(9.2, 14, sstep(9.3, 10, t)) : t < 19.3 ? lerp(14, 15.4, (t - 10) / 9.3)
  : t < 20 ? lerp(15.4, 17.3, sstep(19.3, 20, t)) : lerp(17.3, 18.1, clamp((t - 20) / 11));

/** Tableau du matin : la chaîne d'énergie du prototype. */
function dessinTableau(g, w, h) {
  fondTableau(g, w, h, 'Chaîne d\'énergie'); const d = mainLevee(g, 7); const v = hex(PAL.primaire), o = hex(PAL.accent);
  g.lineWidth = 5; g.font = '700 44px Inter, system-ui, sans-serif';
  [['Vent', 90], ['Éolienne', 410], ['Énergie', 790], ['LED', 1130]].forEach(([s, x], i) => { g.strokeStyle = i % 3 ? v : o; d.rect(x, 300, 230, 130);
    g.fillStyle = v; g.fillText(s, x + 115 - g.measureText(s).width / 2, 382); if (i < 3) { g.strokeStyle = o; d.arrow(x + 240, 365, x + 310, 365); } });
  g.strokeStyle = v; g.lineWidth = 4; d.circ(530, 600, 90); [0, 1, 2].forEach(k => { const a = k * TAU / 3 - Math.PI / 2; d.line([[530, 600], [530 + Math.cos(a) * 85, 600 + Math.sin(a) * 85]]); });
  g.fillStyle = hex(PAL.neutre); g.font = 'italic 500 38px Inter, system-ui, sans-serif'; g.fillText('on mesure, on compare, on améliore', 680, 620);
}

export default {
  id: 'Tplus',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [13, 28], ombre: { aire: 3.6, cible: [0, .6, -1.2] } }));
    const { scene } = ctx; const S = ctx.S;
    S.salle = salle(scene, { fenetre: false, etagere: false }); plante({ parent: scene, x: -3.9, z: -2.7 });
    S.fen = fenetreJour({ parent: scene, x: 3.05, y: 2.05, z: -3.17 });
    S.horl = horloge({ parent: scene, x: -.35, y: 2.5, z: -3.17, r: .26 });

    // ---- l'îlot (matin et fin de journée) + prototype
    const T = S.T = { x: -1.15, z: -.85, w: 1.5, d: 1.0, h: .78 };
    table({ parent: scene, x: T.x, z: T.z, w: T.w, d: T.d, h: T.h });
    const sur = S.sur = group(scene, T.x, T.h, T.z);
    S.eol = eolienne({ parent: sur, x: .14, z: -.12, ry: -Math.PI / 2, h: 2.4, pale: .9, echelle: .25 });
    S.fan = ventilateur({ parent: sur, x: -.38, z: -.12, ry: Math.PI / 2, echelle: 1.3 });
    S.led = barreLED({ parent: sur, x: .42, z: -.12, n: 5 }); S.led.root.rotation.y = Math.PI / 2; S.led.root.scale.setScalar(1.6);
    carnet({ parent: sur, x: -.45, z: -.38, ry: .2, echelle: .8 }); carnet({ parent: sur, x: .45, z: -.36, ry: -.3, echelle: .8 });
    S.board = tableau({ parent: scene, x: T.x, z: -2.62, w: 1.9, h: 1.05, hauteur: 1.62, dessin: dessinTableau });
    S.tabIlot = [[-1.5, -1.72], [-.8, -1.72], [-.03, -.85], [-1.97, -.12]].map(([x, z]) => tabouret({ parent: scene, x, z }));

    // ---- la salle PC (après-midi)
    const D = S.D = { x: 1.55, z: -1.75, w: 2.4, d: .75, h: .78 };
    table({ parent: scene, x: D.x, z: D.z, w: D.w, d: D.d, h: D.h });
    const sur2 = group(scene, D.x, D.h, D.z);
    S.pcs = [-.75, 0, .75].map((x, i) => portable({ parent: sur2, x, z: -.1, ry: Math.PI, ecran: i === 1 ? ecranCode : ecranCAO }));
    S.pcs[2].draw(2.3, {}, ecranCAO);
    S.tabPC = [-.75, 0, .75].map(x => tabouret({ parent: scene, x: D.x + x, z: -2.45 }));
    // deux écrans muraux qui recopient les portables (même texture : rien à redessiner en plus) → écrans ET visages dans le même plan
    [[.58, 0], [1.5, 1]].forEach(([x, i]) => { mesh(box(.88, .57, .04), mat(0x1c2620), x, 1.86, -3.17, scene).castShadow = false;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.82, .51), new THREE.MeshBasicMaterial({ map: S.pcs[i].tex, toneMapped: false })); m.position.set(x, 1.86, -3.145); scene.add(m); });

    // ---- la prof et quatre élèves
    S.P = eleve({ parent: scene, peau: 'beige', cheveux: 'brun', coiffure: 'chignon', fille: true, lunettes: true, taille: 1.1, haut: PAL.primaire, bas: PAL.pantalons[3], chaussures: PAL.neutre });
    S.e1 = eleve({ parent: scene, peau: 'fonce', cheveux: 'noir', coiffure: 'court', manchesCourtes: true, haut: PAL.habits[4], bas: PAL.pantalons[0], chaussures: PAL.clair });
    S.e2 = eleve({ parent: scene, peau: 'dore', cheveux: 'noir', coiffure: 'tresses', fille: true, haut: PAL.habits[1], bas: PAL.pantalons[2], chaussures: PAL.vif });
    S.e3 = eleve({ parent: scene, peau: 'caramel', cheveux: 'brunFonce', coiffure: 'frange', lunettes: true, haut: PAL.habits[2], bas: PAL.pantalons[1], chaussures: PAL.clair });
    S.e4 = eleve({ parent: scene, peau: 'clair', cheveux: 'auburn', coiffure: 'queue', fille: true, haut: PAL.habits[6], bas: PAL.pantalons[4], chaussures: PAL.clair });
    const tous = S.tous = [S.P, S.e1, S.e2, S.e3, S.e4];

    // ---- perf : têtes fusionnées, petits détails sans ombre, décor fusionné
    tous.forEach(el => { fusionner(el.head, [...el.eyes.flat(), ...el.brows, el.mouth]);
      el.root.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < .12) o.castShadow = false; } }); });
    fusionner(S.salle.root);

    // ---- bulles, pastilles
    S.bQ = bulle(scene, 'question'); S.bA = bulle(scene, 'ampoule'); S.bCode = bulle(scene, 'code'); S.bEng = bulle(scene, 'engrenage'); S.bEcl = bulle(scene, 'eclair', { taille: .42 });
    S.ok = pastille(scene, 'Ça marche !'); S.fix = pastille(scene, 'Bug corrigé !', { largeur: .78 });
    S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- caméra
    S.plans = {
      m1: { pos: [1.0, 2.5, 3.6], look: [-1.25, 1.28, -1.3] }, m1b: { pos: [.85, 2.45, 3.35], look: [-1.25, 1.3, -1.3] },
      m2: { pos: [.5, 2.1, 1.95], look: [-1.4, 1.26, -1.3], fov: 32 }, m2b: { pos: [.4, 2.05, 1.8], look: [-1.4, 1.28, -1.3], fov: 32 },
      h1: { pos: [1.3, 1.95, -.05], look: [1.3, 2.3, -3.2], fov: 44 }, h2: { pos: [1.25, 1.98, -.3], look: [1.3, 2.3, -3.2], fov: 44 },
      a1: { pos: [1.7, 2.1, 1.95], look: [1.55, 1.22, -2.2] }, a1b: { pos: [1.55, 2.06, 1.75], look: [1.55, 1.24, -2.2] },
      a2: { pos: [2.75, 2.05, .6], look: [1.15, 1.38, -2.6], fov: 38 }, a2b: { pos: [2.65, 2.02, .45], look: [1.15, 1.38, -2.6], fov: 38 },
      f1: { pos: [-.65, 2.75, 2.15], look: [-1.22, 1.0, -1.05], fov: 32 }, f1b: { pos: [-.7, 2.72, 2.0], look: [-1.22, 1.02, -1.05], fov: 32 },
      f2: { pos: [1.1, 2.3, 3.0], look: [-.7, 1.0, -1.2] }, f2b: { pos: [1.35, 2.45, 3.4], look: [-.6, 1.0, -1.2] },
    };

    // ---- texte : titre + repère « journée » (arc du soleil + moment de la journée)
    const ov = ctx.ov; const c = PAL.css;
    ov.standard('Une journée en <em>STI2D</em>');
    const O = S.O = {};
    O.arc = ov.el(`<svg width="380" height="130" viewBox="0 0 380 130"><path d="M 30 118 A 175 175 0 0 1 350 118" fill="none" stroke="${c.trait}" stroke-width="5" stroke-dasharray="4 12" stroke-linecap="round"/>
      <line x1="10" y1="120" x2="370" y2="120" stroke="${c.texte}" stroke-opacity=".5" stroke-width="3"/></svg>`, { left: '96px', top: '58px' });
    O.soleil = ov.el('', { left: '96px', top: '58px', width: '46px', height: '46px', borderRadius: '50%', background: c.accent, boxShadow: `0 0 26px 10px rgba(243,156,18,.55)` });
    const pill = { left: '96px', top: '200px', fontSize: '48px', fontWeight: '800', padding: '10px 28px', borderRadius: '40px', whiteSpace: 'nowrap',
      background: `rgba(${c.bandeRGB},.88)`, color: c.texte, border: '2px solid rgba(255,255,255,.35)' };
    O.p1 = ov.el(`<span style="color:${c.accent}">Matin</span> · cours en îlot`, pill);
    O.p2 = ov.el(`<span style="color:${c.accent}">Après-midi</span> · projet en salle PC`, pill);
    O.p3 = ov.el(`<span style="color:${c.accent}">Fin de journée</span> · ça marche !`, pill);
  },

  update(t, ctx) {
    const S = ctx.S, camera = ctx.camera, { P, e1, e2, e3, e4, T, D, plans, O } = S;
    const h = heure(t); const soir = clamp((h - 15.5) / 2.6);
    // ---------------- le temps qui passe
    S.fen.heure(h); S.horl.regler(h);
    ctx.hemi.intensity = lerp(1.55, 1.25, soir); ctx.sun.intensity = lerp(2.4, 2.0, soir);
    ctx.sun.color.setHex(0xfff1dc).lerp(new THREE.Color(0xffa060), soir * .8);
    const ph = t < 9.65 ? 0 : t < 19.65 ? 1 : 2; // les élèves changent de place pendant les plans sur l'horloge
    S.tabIlot.forEach(tb => { tb.root.visible = ph === 0; });

    // ---------------- prototype (fin de journée)
    const go = 20.6; const vent = 16 * rampe(t - go, .9) * (ph === 2 ? 1 : 0);
    S.fan.tourner(vent, ph === 2 ? sstep(go, go + .6, t) : 0); S.fan.bouton(ph === 2 ? sstep(go - .05, go + .05, t) : 0);
    const eolA = ph === 2 ? 9 * rampe(t - (go + .6), 1.6) : (ph === 0 ? .4 : 1.1);
    S.eol.tourner(eolA); S.led.niveau(ph === 2 ? sstep(21.4, 22.3, t) : 0);
    // écrans de l'après-midi
    if (ph === 1) { S.pcs[0].draw(t, {}, ecranCAO); S.pcs[1].draw(t, { avance: .3 + .06 * (t - 10), erreur: pulse(t, 13.6, 13.8, 16.2, 16.4), ok: sstep(16.3, 16.7, t) }, ecranCode); }

    // ---------------- personnages
    const tete = (el) => el.tete();
    if (ph === 0) this.matin(t, ctx); else if (ph === 1) this.apres(t, ctx); else this.fin(t, ctx);

    // ---------------- caméra
    camShots(camera, t, [[0, plans.m1], [4.55, plans.m1b], [4.6, plans.m2], [9.25, plans.m2b], [9.3, plans.h1], [9.95, plans.h2], [10.0, plans.a1], [14.55, plans.a1b],
      [14.6, plans.a2], [19.25, plans.a2b], [19.3, plans.h1], [19.95, plans.h2], [20.0, plans.f1], [23.2, plans.f1b], [25.4, plans.f2], [31, plans.f2b]]);
    camDrift(camera, t, .015);

    // ---------------- bulles, pastilles (après la caméra)
    S.bQ.montrer(t, 3.3, 5.6, e4.tete(), camera, { dx: .9, dy: .2 });
    S.bA.montrer(t, 7.0, 9.1, e4.tete(), camera, { dx: .9, dy: .2 });
    S.bCode.montrer(t, 10.6, 13.2, e2.tete(), camera, { dx: .32, dy: .3 });
    S.fix.montrer(t, 16.5, 18.6, toW(S.pcs[1].root, 0, .45, 0), camera, { dx: 0, dy: .1 }); PX(S.fix, camera);
    S.eclat.jouer(t, 17.85, S.meetPC || v3(), .6);
    S.bEcl.montrer(t, 21.0, 22.3, toW(S.eol.rotor, 0, 0, 0), camera, { dx: .2, dy: .25 });
    S.ok.montrer(t, 22.6, 28.2, toW(S.sur, 0, .5, -.1), camera, { dx: .1, dy: 0 }); PX(S.ok, camera);
    S.eclat2.jouer(t, 22.65, toW(S.sur, .12, .5, -.1), .8);

    // ---------------- texte
    ctx.ov.intro(t);
    const u = clamp((h - 7) / 12); const a = Math.PI + .42 + u * (Math.PI - .84); // le soleil suit l'arc (centre 190, 293 ; r 175)
    O.arc.voir(sstep(.2, .7, t)); O.soleil.voir(sstep(.3, .8, t), { dx: 190 + Math.cos(a) * 175 - 23, dy: 293 + Math.sin(a) * 175 - 23 });
    O.p1.fenetre(t, .4, 9.55, .35); O.p2.fenetre(t, 9.75, 19.55, .35); O.p3.fenetre(t, 19.75, 31.5, .35);
    void tete;
  },

  // ================================================================ MATIN : cours en îlot
  matin(t, ctx) {
    const S = ctx.S, { P, e1, e2, e3, e4, T } = S;
    const proto = toW(S.sur, -.1, .2, -.12), tab = S.board.point(-.45 + .25 * Math.sin(t * 1.3) * pulse(t, .4, 1, 2.6, 3.2), .1, .14);
    const vueTab = pulse(t, .3, .7, 3.0, 3.5), vueProto = pulse(t, 5.6, 6.0, 8.6, 9.3);
    // la prof (debout au bout de l'îlot)
    P.pose(t, { x: -2.3, z: -1.75, ry: .75 }); P.pencher(.06 + .14 * vueProto);
    P.pointer('d', tab, vueTab).pointer('g', proto, vueProto).main('d', P.local(-.12, .3, .26), pulse(t, 3.6, 4.0, 5.4, 5.8));
    P.regarder(tab, vueTab).regarder(e4.tete(), pulse(t, 3.4, 3.8, 5.6, 6.0)).regarder(proto, vueProto).regarder(e1.tete(), 1 - Math.max(vueTab, vueProto, pulse(t, 3.4, 3.8, 5.6, 6.0)));
    if (t > 7.2 && t < 8.4) P.hocher(t, pulse(t, 7.2, 7.4, 8.0, 8.4)); P.sourire(.5 + .3 * pulse(t, 7, 7.4, 9, 9.4)).fin();
    // élèves assis
    const assis = (el, x, z, ry, o = {}) => { el.pose(t, { x, z, ry, calme: .3 }); el.asseoir(.6); el.pencher(o.pench ?? .12); };
    const ecrit = (el, x, z, w) => el.main('d', toW(S.sur, x + .03 * Math.sin(t * 7), .03, z + .02 * Math.cos(t * 5)), w);
    assis(e1, -1.5, -1.72, 0); ecrit(e1, -.45, -.38, pulse(t, 3.4, 3.8, 6.0, 6.5) + pulse(t, 8.2, 8.5, 9.4, 9.6));
    e1.main('g', toW(S.sur, -.25, .02, -.4)).regarder(tab, vueTab).regarder(toW(S.sur, -.45, 0, -.38), pulse(t, 3.4, 3.8, 6.0, 6.5)).regarder(proto, vueProto).sourire(.3).fin();
    assis(e2, -.8, -1.72, 0); e2.main('g', toW(S.sur, .35, .02, -.38)).main('d', toW(S.sur, .1, .02, -.4));
    e2.regarder(tab, vueTab).regarder(P.tete(), pulse(t, 3.4, 3.8, 5.4, 5.8)).regarder(proto, vueProto); if (t > 7.3 && t < 8.5) e2.hocher(t, pulse(t, 7.3, 7.5, 8.1, 8.5)); e2.sourire(.35).fin();
    assis(e3, -.03, -.85, -Math.PI / 2); e3.main('g', toW(S.sur, .55, .02, .1)).main('d', toW(S.sur, .55, .02, -.25), 1 - pulse(t, 1.5, 1.9, 2.8, 3.2));
    e3.main('d', e3.local(-.08, .58, .2), pulse(t, 1.5, 1.9, 2.8, 3.2)); // main sous le menton : il réfléchit
    e3.regarder(tab, vueTab).regarder(P.tete(), 1 - Math.max(vueTab, vueProto)).regarder(proto, vueProto).sourire(.3 + .4 * pulse(t, 7.5, 7.8, 9, 9.4)).fin();
    // e4 lève la main, pose sa question, comprend
    const main = pulse(t, 3.1, 3.45, 4.6, 5.0);
    assis(e4, -1.97, -.12, 2.45, { pench: .06 }); e4.topeLa('d', e4.local(-.22, 1.0, .12), main).main('g', toW(S.sur, -.5, .02, .3), 1 - main * .3);
    e4.regarder(tab, vueTab).regarder(P.tete(), pulse(t, 3.2, 3.5, 6.0, 6.4)).regarder(proto, vueProto);
    if (t > 7.0 && t < 8.6) e4.hocher(t, pulse(t, 7.0, 7.2, 8.2, 8.6)); e4.sourire(.2 + .6 * pulse(t, 7.0, 7.3, 9.2, 9.6)).fin();
  },

  // ================================================================ APRÈS-MIDI : projet en salle PC
  apres(t, ctx) {
    const S = ctx.S, { P, e1, e2, e3, e4, D, pcs } = S;
    const ecran = (i) => pcs[i].ecranCentre();
    const tapeK = (a, b) => 1 - pulse(t, a, a + .3, b - .3, b);
    // assis derrière le bureau, face à la caméra du plan a1
    const assis = (el, i, ry = 0) => { el.pose(t, { x: D.x + [-.75, 0, .75][i], z: -2.45, ry, calme: .3 }); el.asseoir(.6); };
    // e1 : CAO ; se tourne vers e2 pour lui montrer (bulle engrenage), tope-là quand le bug est corrigé
    const hf = pulse(t, 17.4, 17.75, 18.05, 18.5);
    S.meetPC = v3(D.x - .38, 1.48, -2.25);
    assis(e1, 0, .25 * hf); e1.pencher(.18 * (1 - hf));
    e1.taper(pcs[0], t, tapeK(14.8, 17.0) * (1 - hf)).pointer('g', ecran(0), pulse(t, 15.0, 15.3, 16.4, 16.8)).topeLa('g', S.meetPC.clone().add(v3(.03, 0, 0)), hf);
    e1.regarder(e2.tete(), pulse(t, 15.0, 15.3, 16.4, 16.8) * .7).regarder(S.meetPC, hf).sourire(.35 + .5 * hf).fin();
    // e2 : code → bug → corrigé
    assis(e2, 1, -.25 * hf); e2.pencher(.2 * (1 - hf));
    e2.taper(pcs[1], t * (t > 16 && t < 16.8 ? 1.7 : 1), tapeK(13.8, 15.9) * (1 - hf)).main('d', e2.local(-.16, .62, .15), pulse(t, 13.9, 14.2, 14.9, 15.3)).topeLa('d', S.meetPC.clone().add(v3(-.03, 0, 0)), hf);
    e2.regarder(ecran(0), pulse(t, 15.2, 15.5, 16.0, 16.3)).regarder(S.meetPC, hf); e2.sourire(.3 + .6 * Math.max(hf, sstep(16.4, 16.8, t) * (1 - sstep(18.6, 19.2, t)))).fin();
    // e3 : la prof vient l'aider
    const aide = pulse(t, 12.4, 12.9, 14.4, 14.9);
    assis(e3, 2); e3.pencher(.18); e3.taper(pcs[2], t, 1 - aide).regarder(P.tete(), pulse(t, 12.6, 12.9, 13.4, 13.7));
    if (t > 13.6 && t < 14.6) e3.hocher(t, pulse(t, 13.6, 13.8, 14.2, 14.6)); e3.sourire(.3 + .4 * aide).fin();
    // e4 debout derrière e1/e2, regarde les écrans
    e4.pose(t, { x: D.x - .38, z: -2.95, ry: .05 }); e4.pencher(.2); e4.main('d', e4.local(-.2, .02, .08)).hanche('g').pointer('d', ecran(1), pulse(t, 16.0, 16.3, 16.9, 17.3));
    e4.regarder(ecran(0), 1 - pulse(t, 15.8, 16.1, 17.2, 17.5)).regarder(ecran(1), pulse(t, 15.8, 16.1, 17.2, 17.5)); e4.sourire(.4 + .4 * hf).sauter(Math.sin(prog(t, 17.6, 18.1) * Math.PI) * .7).fin();
    // la prof arrive de la droite, se penche vers l'écran de e3
    const m = { de: [3.3, -1.25], a: [D.x + 1.25, -2.4], t0: 10.2, t1: 12.2, ryFin: -1.9 };
    if (t < 14.6) { P.pose(t, { x: 3.3, z: -1.25 }); P.marcher(t, m); } else P.pose(t, { x: 2.55, z: -2.9, ry: -.35 }); // plan de profil : elle est passée derrière
    P.pencher(.28 * aide);
    P.pointer('d', ecran(2), pulse(t, 12.7, 13.0, 13.9, 14.3)).regarder(ecran(2), aide).regarder(e3.tete(), pulse(t, 13.4, 13.7, 14.3, 14.6));
    P.applaudir(t, pulse(t, 17.6, 17.9, 18.8, 19.2)); P.regarder(S.meetPC, pulse(t, 17.3, 17.6, 19, 19.3)); P.sourire(.5).fin();
  },

  // ================================================================ FIN DE JOURNÉE : le prototype fonctionne
  fin(t, ctx) {
    const S = ctx.S, { P, e1, e2, e3, e4 } = S;
    const go = 20.6; const proto = toW(S.sur, 0, .2, -.1);
    const joie = pulse(t, 22.6, 23.0, 31, 32), hf = pulse(t, 23.2, 23.55, 23.9, 24.4);
    const meet = v3(-1.15, 1.86, -1.45), bouton = S.fan.boutonW();
    // e1 et e2 derrière l'îlot, tope-là
    e1.pose(t, { x: -1.5, z: -1.55, ry: .1 }); e1.pencher(.2 * (1 - joie)); e1.tournerVers(meet, hf * .7);
    e1.main('d', toW(S.sur, -.35, .02, -.45), 1 - joie).main('g', toW(S.sur, -.05, .02, -.45), 1 - joie).topeLa('g', meet.clone().add(v3(-.03, 0, 0)), hf).poing('d', joie * (1 - hf));
    e1.regarder(proto).regarder(meet, hf).sauter(Math.sin(prog(t, 22.7, 23.2) * Math.PI)).sourire(Math.max(joie, .2)).fin();
    e2.pose(t, { x: -.8, z: -1.55, ry: -.1 }); e2.pencher(.2 * (1 - joie)); e2.tournerVers(meet, hf * .7);
    e2.main('g', toW(S.sur, .45, .02, -.45), 1 - joie).topeLa('d', meet.clone().add(v3(.03, 0, 0)), hf).poing('g', joie * (1 - hf));
    e2.main('d', e2.local(-.1, .5, .22), pulse(t, 20.1, 20.4, 22.1, 22.5) * (1 - joie)); // mains jointes : suspense
    e2.regarder(proto).regarder(meet, hf).sauter(Math.sin(prog(t, 22.8, 23.3) * Math.PI)).sourire(Math.max(joie, .2)).fin();
    // e3 appuie sur le bouton du ventilateur
    e3.pose(t, { x: -2.18, z: -.82, ry: Math.PI / 2 }); e3.pencher(.18 + .12 * pulse(t, go - .9, go - .4, go + .3, go + .8));
    e3.pointer('d', bouton.clone().add(v3(0, .015, 0)), pulse(t, go - .9, go - .3, go + .25, go + .8)).poing('g', joie).poing('d', joie, .95);
    e3.regarder(bouton, pulse(t, 20.0, 20.1, go + .2, go + .5)).regarder(toW(S.eol.rotor, 0, 0, 0), sstep(go + .3, go + .8, t) * (1 - joie)).regarder(e4.tete(), pulse(t, 26.2, 26.6, 28, 28.4));
    e3.sauter(Math.sin(prog(t, 22.65, 23.15) * Math.PI)).sourire(Math.max(joie, .25)).fin();
    // e4 devant à gauche : penchée, puis applaudit
    e4.pose(t, { x: -1.95, z: -.08, ry: 2.45 }); e4.pencher(.22 * (1 - joie));
    e4.main('d', toW(S.sur, -.5, .02, .3), 1 - joie).applaudir(t, joie).regarder(toW(S.led.root, 0, 0, 0), pulse(t, 21.3, 21.6, 22.4, 22.8)).regarder(proto, 1 - pulse(t, 21.3, 21.6, 22.4, 22.8));
    e4.sauter(Math.sin(prog(t, 22.8, 23.4) * Math.PI) * .8).sourire(Math.max(joie, .25)).fin();
    // la prof au bout de l'îlot : bras croisés (hanches), puis applaudit
    P.pose(t, { x: -.08, z: -.62, ry: -1.75 }); P.pencher(.05);
    P.hanche('d', 1 - joie).hanche('g', 1 - joie).applaudir(t, joie * (1 - pulse(t, 27.2, 27.5, 28.5, 28.8))).poing('d', pulse(t, 27.2, 27.5, 28.5, 28.8), .9);
    P.regarder(proto).regarder(e1.tete(), pulse(t, 26, 26.4, 27.4, 27.8)).sourire(.4 + .5 * joie).fin();
  },
};
