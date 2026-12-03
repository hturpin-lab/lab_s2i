// STI2D · T3 « 4 spécialités, 4 univers » — 45 s (5 min) · 30 s (3 min) · 15 s (90 s)
// Un carrousel tournant porte 4 îlots 3D, chacun « vivant » avec un·e élève :
//   AC   Architecture et Construction : un immeuble monte étage par étage dans sa maquette numérique (filaire), grue, tablette
//   EE   Énergies et Environnement : panneaux solaires, éolienne, borne de gestion de l'énergie (jauge, flux)
//   ITEC Innovation Technologique et Éco-Conception : CAO sur portable, impression 3D, filament recyclé (éco-conception)
//   SIN  Systèmes d'Information et Numérique : code, routeur, lampe et capteur connectés, liens réseau
// Déroulé (le carrousel tourne, la caméra reste face à l'îlot présenté ; carte de la spécialité à gauche) :
//   0 – 2,7 s   vue d'ensemble : les 4 îlots, nommés
//   3,3 – 12,8  tour 1 rapide : AC → EE → ITEC → SIN (≈ 2 s chacun, une action clé par îlot)
//  13,5 – 15    retour à la vue d'ensemble, noms affichés                                   ← coupe 90 s
//  15,6 – 28,6  tour 2, plan plus bas et plus proche : maison qui sort de sa maquette, nuage → l'éolienne prend
//               le relais, 2e pièce imprimée + feuille (éco-conception), tout s'allume en réseau
//  29,3 – 30,6  vue d'ensemble                                                              ← coupe 3 min
//  30,6 – 40    un tour complet en plan large : chaque élève salue quand son îlot passe devant
//  40 – 45      vue d'ensemble finale, tout le monde exulte (tient jusqu'à 45,6 s)
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, smoother, keys, v3, toW, mat, matBasic, mesh, box, cyl, ico, group, makeStage, camShots, camDrift, glow, noShadow } from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { portable, panneauPV, eolienne, batiment, imprimante3D, ecranCode, ecranCAO } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { BLEU_INFO, casqueChantier, tablette, grue, filaire, borne, routeur, lampe, capteur, iconeFeuille } from '../kit/extra/t235_outils.js';

const PI = Math.PI, R0 = PI / 4, RC = 2.35, HI = .2; // R0 : angle « vue d'ensemble » ; RC : rayon du carrousel ; HI : hauteur du dessus d'un îlot
// Angle du carrousel : îlot i face caméra quand r = -i·π/2 (modulo 2π). Toujours dans le même sens.
const ROT = [[0, R0], [2.4, R0], [2.9, 0], [4.9, 0], [5.4, -PI / 2], [7.4, -PI / 2], [7.9, -PI], [9.9, -PI], [10.4, -1.5 * PI], [12.4, -1.5 * PI],
  [13.0, -1.75 * PI], [15.0, -1.75 * PI], [15.6, -2 * PI], [18.4, -2 * PI], [19.0, -2.5 * PI], [21.8, -2.5 * PI], [22.4, -3 * PI], [25.2, -3 * PI],
  [25.8, -3.5 * PI], [28.6, -3.5 * PI], [29.3, -3.75 * PI], [30.6, -3.75 * PI], [40.0, -5.75 * PI]];
const FOCUS = [[2.9, 4.9, 0], [5.4, 7.4, 1], [7.9, 9.9, 2], [10.4, 12.4, 3], [15.6, 18.4, 0], [19.0, 21.8, 1], [22.4, 25.2, 2], [25.8, 28.6, 3]];
const VUE = [[0, 2.5], [12.9, 15.4], [28.9, 30.9], [40.0, 99]]; // fenêtres « vue d'ensemble » (noms des îlots)
const SPEC = [
  { code: 'AC', nom: 'Architecture<br>et construction', mots: ['bâtiment', 'maquette numérique'], coul: PAL.css.accent, encre: PAL.css.encre },
  { code: 'EE', nom: 'Énergies<br>et environnement', mots: ['solaire', 'éolien', 'gestion de l\'énergie'], coul: PAL.css.vif, encre: PAL.css.encre },
  { code: 'ITEC', nom: 'Innovation technologique<br>et éco-conception', mots: ['conception', 'impression 3D', 'éco-conception'], coul: PAL.css.carte, encre: PAL.css.encre },
  { code: 'SIN', nom: 'Systèmes d\'information<br>et numérique', mots: ['code', 'objets connectés', 'réseaux'], coul: '#13897d', encre: '#ffffff' },
];
const SARCELLE = 0x13897d; // SIN : vert-bleu (sarcelle), distinct des 3 autres
const COUL3D = [PAL.accent, PAL.vif, PAL.clair, SARCELLE];
/** Petite table d'îlot (3 maillages : plateau + 2 pieds pleins). Dessus à y = .62. */
function etabli(parent, x, z, w) { const g = group(parent, x, 0, z); mesh(box(w, .04, .5), mat(PAL.plateau, { roughness: .7 }), 0, .6, 0, g);
  [-1, 1].forEach(s => mesh(box(.05, .58, .44), mat(PAL.meubleFonce), s * (w / 2 - .06), .29, 0, g)); return g; }

export default {
  id: 'T3',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [16, 38], ombre: { aire: 4.4, cible: [0, .5, .6] }, soleil: [3, 8, 5.5] }));
    const { scene } = ctx; const S = ctx.S;
    plateau(scene, { haloR: 14 });

    // ---- le carrousel : grand disque tournant + moyeu central
    const tour = S.tour = group(scene);
    mesh(cyl(3.72, 3.8, .12, 56), mat(PAL.meubleFonce, { flatShading: false, roughness: .7 }), 0, .06, 0, tour);
    mesh(cyl(3.84, 3.84, .04, 56), mat(PAL.accent, { flatShading: false }), 0, .02, 0, tour);
    mesh(cyl(.45, .55, .3, 12), mat(PAL.plateau), 0, .27, 0, tour);
    S.moyeu = mesh(cyl(.3, .3, .05, 12), mat(PAL.accent), 0, .44, 0, tour);

    // ---- les 4 îlots (repère local : +z vers l'extérieur du carrousel = vers la caméra quand l'îlot est présenté)
    S.ilot = [0, 1, 2, 3].map(i => { const a = i * PI / 2; const g = group(tour, Math.sin(a) * RC, .12, Math.cos(a) * RC); g.rotation.y = a;
      mesh(cyl(1.05, 1.1, HI, 28), mat(PAL.plateau, { roughness: .75 }), 0, HI / 2, 0, g);
      mesh(cyl(1.13, 1.13, .05, 28), mat(COUL3D[i], { roughness: .5 }), 0, .03, 0, g);
      return group(g, 0, HI, 0); });
    const [iAC, iEE, iIT, iSN] = S.ilot;

    // ---------------- AC : immeuble + sa maquette numérique, grue, maison (tour 2), élève à la tablette
    S.bat = batiment({ parent: iAC, x: .3, z: -.28, w: .5, d: .44, h: 1.0, etages: 5, toit: 'vert', couleur: 0xffffff, seed: 3 });
    S.batFil = filaire({ parent: iAC, x: .3, z: -.28, w: .53, d: .47, h: 1.02, etages: 5 });
    S.maison = batiment({ parent: iAC, x: .52, z: .42, w: .36, d: .3, h: .3, etages: 2, toit: 'pente', couleur: PAL.clair, seed: 5 });
    S.maisonFil = filaire({ parent: iAC, x: .52, z: .42, w: .39, d: .33, h: .31, etages: 2, toit: 'pente' });
    S.grue = grue({ parent: iAC, x: -.3, z: -.62, h: 1.45, fleche: .85 });
    S.bloc = mesh(box(.12, .07, .1), mat(PAL.trait), 0, -.035, 0, S.grue.charge); S.bloc.castShadow = false;
    S.A = eleve({ parent: iAC, fille: true, peau: 'beige', cheveux: 'chatain', coiffure: 'queue', haut: PAL.habits[0], bas: PAL.pantalons[3], chaussures: PAL.clair });
    casqueChantier(S.A);
    S.tab = tablette({ parent: scene });

    // ---------------- EE : panneaux, éolienne, borne, liens d'énergie, nuage (tour 2)
    S.pv = panneauPV({ parent: iEE, x: -.05, z: -.42, ry: .2, cols: 2, pw: .34, ph: .52, incl: .5 });
    S.eol = eolienne({ parent: iEE, x: .58, z: -.55, ry: -.25, h: 1.35, pale: .42 });
    S.borne = borne({ parent: iEE, x: .55, z: .3, ry: -.55 });
    S.liensE = [[v3(-.05, .35, -.42), v3(.55, .5, .3)], [v3(.58, .3, -.55), v3(.55, .55, .3)]].map(([a, b]) => {
      const m = a.clone().lerp(b, .5); m.y += .35; const c = new THREE.QuadraticBezierCurve3(a, m, b);
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(20)), new THREE.LineBasicMaterial({ color: PAL.accentClair, transparent: true, opacity: .55 })); iEE.add(ln);
      return { c, billes: [0, 1, 2].map(() => glow(PAL.accent, .16, iEE)) }; });
    S.nuage = group(iEE, 0, 2.0, -.75); const nm = mat(0xffffff, { roughness: 1 });
    [[-.2, 0, .0, .22], [.05, .05, .02, .26], [.28, -.02, 0, .19], [.1, -.06, .12, .18]].forEach(([x, y, z, r]) => mesh(ico(r, 0), nm, x, y, z, S.nuage).scale.y = .7);
    noShadow(S.nuage);
    S.B = eleve({ parent: iEE, peau: 'ebene', cheveux: 'noir', coiffure: 'court', haut: PAL.habits[4], bas: PAL.pantalons[0], manchesCourtes: true, chaussures: PAL.clair });

    // ---------------- ITEC : table, imprimante 3D, portable en CAO, bobine de filament recyclé
    etabli(iIT, .05, -.2, 1.15);
    S.imp = imprimante3D({ parent: iIT, x: -.25, y: .62, z: -.2, ry: .25, echelle: .85 });
    S.pcI = portable({ parent: iIT, x: .17, y: .62, z: -.12, ry: PI - .55, ecran: ecranCAO });
    const bob = group(iIT, .45, .62 + .09, -.05); bob.rotation.z = PI / 2;
    mesh(cyl(.09, .09, .07, 14), mat(PAL.vif), 0, 0, 0, bob); mesh(cyl(.04, .04, .075, 8), mat(PAL.clair), 0, 0, 0, bob);
    S.bobine = bob;
    S.C = eleve({ parent: iIT, fille: true, peau: 'brun', cheveux: 'noir', coiffure: 'tresses', haut: PAL.habits[1], bas: PAL.pantalons[1], lunettes: true, chaussures: PAL.vif });

    // ---------------- SIN : table, portable (code), routeur, lampe, capteur, liens réseau
    etabli(iSN, -.05, -.2, 1.05);
    S.pcS = portable({ parent: iSN, x: -.2, y: .62, z: -.15, ry: PI + .35, ecran: ecranCode });
    S.rout = routeur({ parent: iSN, x: .3, y: .62, z: -.12, ry: -.2 });
    S.lampe = lampe({ parent: iSN, x: .62, z: .22, h: .78 });
    mesh(box(.12, .42, .12), mat(PAL.meubleFonce), -.78, .21, -.45, iSN);
    S.capt = capteur({ parent: iSN, x: -.78, y: .42, z: -.45, ry: .4 });
    const hubN = v3(.3, .82, -.12);
    S.liensN = [v3(.62, .9, .22), v3(-.78, .62, -.45), v3(-.2, .8, -.2)].map((b, i) => {
      const m = hubN.clone().lerp(b, .5); m.y += .3; const c = new THREE.QuadraticBezierCurve3(hubN, m, b);
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(20)), new THREE.LineBasicMaterial({ color: 0x35c2b0, transparent: true, opacity: 0 })); iSN.add(ln);
      return { c, ln, bille: glow(0x35c2b0, .17, iSN), i }; });
    S.D = eleve({ parent: iSN, peau: 'clair', cheveux: 'brun', coiffure: 'afro', haut: PAL.habits[5], bas: PAL.pantalons[2], casque: PAL.accent, chaussures: PAL.clair });

    // ---- budget : petits détails sans ombre portée
    [S.grue.root, S.rout.root, S.capt.root, S.lampe.root, S.tab.root, S.borne.root, S.A.head, S.B.head, S.C.head, S.D.head].forEach(noShadow);
    // ---- placement des élèves devant leur portable (repère de l'îlot)
    const devant = (pc, d) => { const p = pc.root.position, ry = pc.root.rotation.y; return { x: p.x + Math.sin(ry) * d, z: p.z + Math.cos(ry) * d, ry: ry + PI }; };
    S.base = { A: { x: -.5, z: .28, ry: .75 }, B: { x: -.55, z: .32, ry: .85 }, C: devant(S.pcI, .58), D: devant(S.pcS, .58) };

    // ---- bulles, pastilles, éclats
    S.bulA = bulle(scene, 'ampoule'); S.bulD = bulle(scene, 'wifi'); S.bulC = bulle(scene, iconeFeuille, { taille: .55 }); S.bulB = bulle(scene, 'eclair');
    S.pImp = pastille(scene, 'Imprimé !', { largeur: 1.4 }); S.pCo = pastille(scene, 'Connecté !', { largeur: 1.4 }); S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- caméra
    S.plans = {
      O: { pos: [0, 12.6, 15.6], look: [0, -.6, -.6] }, O2: { pos: [.35, 12.4, 15.3], look: [0, -.55, -.6] },
      F: { pos: [0, 2.6, 9.9], look: [0, 1.3, 2.35] }, Fb: { pos: [.4, 2.55, 9.6], look: [0, 1.32, 2.35] },
      G: { pos: [1.3, 1.95, 9.75], look: [-.1, 1.45, 2.35] }, Gb: { pos: [1.0, 1.9, 9.45], look: [-.1, 1.46, 2.35] },
      W: { pos: [-2.6, 4.2, 11.6], look: [0, .7, .4] }, W2: { pos: [2.6, 4.3, 11.4], look: [0, .7, .4] },
    };

    // ---- texte : titre, noms des îlots (vue d'ensemble), carte de la spécialité présentée (gauche)
    ctx.ov.standard('4 spécialités, <em>4 univers</em>');
    // vue d'ensemble : légende aux 4 coins (même place que l'îlot à l'écran), sigle + nom complet
    const COIN = [{ right: '96px', top: '470px' }, { right: '96px', top: '170px' }, { left: '96px', top: '170px' }, { left: '96px', top: '470px' }]; // AC av-d, EE ar-d, ITEC ar-g, SIN av-g
    S.lab = SPEC.map((s, i) => ctx.ov.el(`<div style="font-size:60px;font-weight:900;line-height:1;margin-bottom:6px">${s.code}</div><div style="font-size:40px;font-weight:700;line-height:1.1">${s.nom}</div>`,
      { ...COIN[i], padding: '12px 24px 14px', borderRadius: '22px', background: s.coul, color: s.encre, border: '3px solid rgba(255,255,255,.75)', boxShadow: '0 10px 28px rgba(0,0,0,.3)', textAlign: i < 2 ? 'right' : 'left', letterSpacing: '-.01em' }));
    // tour complet : sigle seul, qui suit son îlot
    S.sig = SPEC.map(s => ctx.ov.etiquette(s.code).css({ fontSize: '60px', fontWeight: 900, padding: '6px 26px', borderRadius: '20px', background: s.coul, color: s.encre, border: '3px solid rgba(255,255,255,.75)' }));
    // îlot présenté : bandeau en haut (hors du sujet) — sigle + nom complet, puis mots-clés
    S.carte = SPEC.map(s => ctx.ov.el(
      `<div style="display:flex;align-items:center;gap:22px;margin-bottom:14px"><span style="background:${s.coul};color:${s.encre};font-size:64px;font-weight:900;line-height:1;padding:8px 24px 10px;border-radius:18px">${s.code}</span>` +
      `<span style="font-size:50px;font-weight:800;line-height:1.05;white-space:nowrap">${s.nom.replace('<br>', ' ')}</span></div>` +
      `<div style="display:flex;gap:16px">` + s.mots.map(m => `<span style="padding:6px 24px 8px;border-radius:30px;font-size:40px;font-weight:700;white-space:nowrap;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.4)">${m}</span>`).join('') + `</div>`,
      { left: '96px', top: '56px', padding: '18px 30px 20px', borderRadius: '28px', background: 'rgba(var(--bandeRGB),.88)', border: '2px solid rgba(255,255,255,.3)', boxShadow: '0 14px 40px rgba(0,0,0,.35)', color: 'var(--texte)' }));
  },

  update(t, ctx) {
    const S = ctx.S, { A, B, C, D, plans } = S; const camera = ctx.camera;

    // ================= carrousel
    const r = keys(t, ROT); S.tour.rotation.y = r; S.moyeu.rotation.y = -r * 2;
    S.tour.updateMatrixWorld(true);
    const zMonde = (i) => RC * Math.cos(i * PI / 2 + r); // profondeur de l'îlot i (grand = devant)
    const fin = sstep(40.3, 40.9, t);                    // exultation finale
    const salut = (i) => t > 30.6 && t < 40.4 ? sstep(1.4, 2.2, zMonde(i)) * pulse(t, 30.6, 31.2, 39.6, 40.2) : 0;

    // ================= AC
    const etages = [.5, 1.2, 3.0, 3.4, 3.8];
    const kB = etages.reduce((s, t0) => s + backOut(prog(t, t0, t0 + .35)), 0) / 5;
    S.bat.root.scale.set(1, Math.max(.001, kB), 1); S.bat.root.visible = kB > .01; S.bat.toit.visible = t > 4.2; S.bat.toit.scale.setScalar(Math.max(.001, pop(t, 4.2, .4)));
    S.bat.allumer(sstep(4.3, 4.7, t) * .6);
    S.batFil.voir(.9 * (1 - sstep(4.4, 5.2, t)) * (.75 + .25 * Math.sin(t * 6)));
    const kM = pop(t, 16.7, .9); S.maison.root.visible = kM > .01; S.maison.root.scale.set(1, Math.max(.001, kM), 1); S.maison.allumer(sstep(17.7, 18, t) * .7);
    S.maisonFil.voir(pulse(t, 15.9, 16.3, 17.6, 18.2) * (.75 + .25 * Math.sin(t * 6)));
    const gc = (t * .9) % 2; S.grue.tete.rotation.y = .5 + .9 * Math.sin(t * .7); S.grue.chariot(.5 + .4 * Math.sin(t * .9)); S.grue.cable(.35 + .2 * Math.sin(t * 1.3)); void gc;
    // élève AC : tablette en main, montre le bâtiment, la maison
    const pBat = toW(S.bat.root, 0, .7, 0), pMai = toW(S.maison.root, 0, .3, 0);
    const ptA = pulse(t, 3.0, 3.35, 4.2, 4.6) + pulse(t, 16.0, 16.35, 17.2, 17.6);
    A.pose(t, S.base.A); A.pencher(.06);
    A.main('d', A.local(-.12, .3, .3)).main('g', A.local(.12, .3, .3));
    A.pointer('d', pBat, pulse(t, 3.0, 3.35, 4.2, 4.6)).pointer('d', pMai, pulse(t, 16.0, 16.35, 17.2, 17.6));
    A.poing('d', pulse(t, 17.75, 18.05, 19.2, 19.7) + fin * .95).saluer('d', t, salut(0));
    A.regarder(toW(S.tab.root)).regarder(pBat, pulse(t, .3, .7, 2.6, 3.0) + ptA * .9).regarder(pMai, pulse(t, 15.9, 16.3, 17.5, 17.9));
    A.sauter(Math.sin(prog(t, 17.8, 18.3) * PI)).sourire(clamp(pulse(t, 4.2, 4.5, 5.4, 6.4) + pulse(t, 17.7, 18, 19.5, 20) + fin + .3)).fin();
    // la tablette suit les mains (après fin())
    const q = new THREE.Quaternion(); A.spine.getWorldQuaternion(q); q.multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), -.85));
    S.tab.root.position.copy(A.local(0, .31, .34)); S.tab.root.quaternion.copy(q);
    S.tab.draw(t, { k: t < 16 ? kB : kM });

    // ================= EE
    const ombre = pulse(t, 19.4, 20.0, 20.9, 21.6);
    S.nuage.position.x = lerp(-1.4, 1.4, prog(t, 19.0, 22.0)); S.nuage.visible = t > 19.0 && t < 22.0;
    S.pv.reflet((.45 + .3 * Math.sin(t * 2)) * (1 - .85 * ombre));
    const vent = 2.6 * t + 3.5 * sstep(19.6, 20.6, t) * (t - 20.1) * 0 + 2.2 * (Math.max(0, t - 19.6) - Math.max(0, t - 22.5)); S.eol.tourner(-vent);
    S.liensE.forEach((l, j) => l.billes.forEach((b, k) => { const u = (t * .7 + k / 3 + j * .17) % 1; b.position.copy(l.c.getPoint(u)); b.material.opacity = Math.sin(u * PI) * (j === 0 ? 1 - .9 * ombre : 1); }));
    S.borne.draw(t, { niveau: .38 + .45 * sstep(5.4, 7.2, t) + .1 * sstep(20.5, 21.6, t), pv: .85 * (1 - .8 * ombre), eol: .45 + .45 * sstep(19.6, 20.4, t) * (1 - sstep(22, 23, t)), conso: .35 + .1 * Math.sin(t) });
    const pEol = toW(S.eol.root, 0, 1.3, 0), pBor = toW(S.borne.root, 0, .45, 0), pNu = S.nuage.getWorldPosition(v3());
    B.pose(t, S.base.B); B.pencher(.05);
    B.pointer('d', pEol, pulse(t, 5.5, 5.85, 6.4, 6.7)).pointer('d', pBor, pulse(t, 6.5, 6.8, 7.3, 7.7)).pointer('g', pNu, pulse(t, 19.3, 19.7, 20.3, 20.6));
    B.poing('g', pulse(t, 20.8, 21.1, 22, 22.5) + fin).poing('d', fin, .9).hanche('g', pulse(t, 1, 1.5, 5.6, 6) * 0).saluer('g', t, salut(1));
    B.regarder(pBor).regarder(pEol, pulse(t, 5.4, 5.7, 6.4, 6.7) + pulse(t, 20.3, 20.6, 21.3, 21.7)).regarder(pNu, pulse(t, 19.2, 19.5, 20.3, 20.6));
    if (t > 21.0 && t < 22.2) B.hocher(t, pulse(t, 21.0, 21.2, 21.9, 22.2));
    B.sauter(Math.sin(prog(t, 20.9, 21.4) * PI)).sourire(clamp(pulse(t, 6.7, 7.0, 8, 8.5) + pulse(t, 20.8, 21.1, 22.5, 23) + fin + .3)).fin();

    // ================= ITEC
    const kI = t < 21 ? prog(t, 0, 9.1) : prog(t, 22.5, 24.4);
    S.imp.imprimer(kI, t);
    S.pcI.draw(t, {}, ecranCAO);
    const tapeC = 1 - pulse(t, 8.5, 8.9, 21.8, 22.2) - pulse(t, 24.1, 24.4, 99, 100);
    C.pose(t, S.base.C); C.pencher(.16 * clamp(tapeC) + .02);
    C.taper(S.pcI, t, clamp(tapeC));
    const pImp = toW(S.imp.root, 0, .3, 0);
    C.applaudir(t, pulse(t, 9.2, 9.4, 10.1, 10.5)).pointer('g', toW(S.bobine), pulse(t, 23.0, 23.4, 24.1, 24.5));
    C.poing('d', pulse(t, 24.5, 24.8, 25.6, 26) + fin).poing('g', fin, .9).saluer('d', t, salut(2));
    C.regarder(pImp, pulse(t, 8.5, 8.8, 10.5, 10.9) + pulse(t, 24.2, 24.5, 26, 27)).regarder(toW(S.bobine), pulse(t, 22.9, 23.2, 24.1, 24.4));
    C.sauter(Math.sin(prog(t, 9.25, 9.7) * PI)).sourire(clamp(pulse(t, 9.1, 9.4, 10.5, 11) + pulse(t, 24.4, 24.7, 26, 26.5) + fin + .25)).fin();

    // ================= SIN
    const tapeD = 1 - pulse(t, 11.1, 11.4, 25.7, 26.0) - pulse(t, 27.4, 27.7, 99, 100);
    S.pcS.draw(t, { avance: clamp(t < 20 ? .3 + (t - 9.9) * .45 : .6 + (t - 25.8) * .3), ok: sstep(10.9, 11.2, t) * (1 - sstep(24, 24.5, t)) + sstep(26.9, 27.2, t) }, ecranCode);
    const res = sstep(11.0, 11.4, t), tout = sstep(26.9, 27.3, t);
    S.lampe.allumer(res * (.85 + .15 * Math.sin(t * 3)), tout > .5 ? (Math.sin(t * 4) > 0 ? BLEU_INFO : PAL.accentClair) : 0xfff0c0);
    S.capt.led(res * (.6 + .4 * Math.sin(t * 7))); S.rout.leds(t, .3 + .7 * res);
    S.liensN.forEach(l => { l.ln.material.opacity = .65 * res; const u = (t * .9 + l.i * .31) % 1; l.bille.position.copy(l.c.getPoint(u)); l.bille.material.opacity = res * Math.sin(u * PI); });
    D.pose(t, S.base.D); D.pencher(.16 * clamp(tapeD) + .02);
    D.taper(S.pcS, t, clamp(tapeD));
    const pLam = toW(S.lampe.tete);
    D.pointer('g', pLam, pulse(t, 11.3, 11.6, 12.3, 12.7)).poing('d', pulse(t, 27.5, 27.8, 28.8, 29.3) + fin).poing('g', pulse(t, 27.5, 27.8, 28.8, 29.3) * .9 + fin, .9).saluer('g', t, salut(3));
    D.regarder(pLam, pulse(t, 11.25, 11.5, 12.4, 12.8) + pulse(t, 26.0, 26.3, 27.2, 27.5));
    D.sauter(Math.sin(prog(t, 27.6, 28.1) * PI)).sourire(clamp(pulse(t, 11.3, 11.6, 12.9, 13.4) + pulse(t, 27.4, 27.7, 29, 29.5) + fin + .3)).fin();
    // bonus vie : le moyeu clignote en vue d'ensemble
    S.moyeu.material.emissive?.setHex(PAL.accent); if (S.moyeu.material.emissive) S.moyeu.material.emissiveIntensity = .25 + .2 * Math.sin(t * 3);

    // ================= caméra
    camShots(camera, t, [[0, plans.O], [2.4, plans.O2], [2.9, plans.F], [12.4, plans.Fb], [13.0, plans.O], [15.0, plans.O2], [15.6, plans.G], [28.6, plans.Gb],
      [29.3, plans.O], [30.6, plans.O2], [31.8, plans.W], [39.2, plans.W2], [40.3, plans.O], [46, plans.O2]]);
    camDrift(camera, t, .02);

    // ================= bulles, pastilles (après la caméra)
    S.bulA.montrer(t, 15.75, 17.4, A.tete(), camera, { dx: .45, dy: .12 });
    S.bulB.montrer(t, 21.0, 22.6, B.tete(), camera, { dx: .45, dy: .12 });
    S.bulC.montrer(t, 23.1, 25.2, C.tete(), camera, { dx: -.46, dy: .12 });
    if (t < 20) S.bulD.montrer(t, 11.4, 12.4, D.tete(), camera, { dx: .42, dy: .12 }); else S.bulD.montrer(t, 26.0, 28.5, D.tete(), camera, { dx: .45, dy: .12 });
    if (t < 20) S.pImp.montrer(t, 9.15, 9.95, pImp, camera, { dx: .35, dy: .45 }); else S.pImp.montrer(t, 24.4, 25.3, pImp, camera, { dx: .35, dy: .45 });
    S.pCo.montrer(t, 27.0, 28.6, pLam, camera, { dx: -.3, dy: .32 });
    if (t < 11) S.eclat.jouer(t, 4.25, toW(S.bat.root, 0, 1.05, 0), .9); else S.eclat.jouer(t, 17.7, toW(S.maison.root, 0, .45, 0), .7);
    S.eclat2.jouer(t, 11.05, pLam, .8);

    // ================= texte : noms des îlots (vues d'ensemble + tour complet), carte de la spécialité présentée
    S.lab.forEach((l, i) => { let k = 0; VUE.forEach(([a, b]) => { k = Math.max(k, pulse(t, a + .15 + i * .08, a + .45 + i * .08, b - .4, b)); });
      const u = clamp(k * 1.5); l.voir(k, { ech: .8 + .2 * backOut(u), dx: (i < 2 ? 1 : -1) * (1 - u) * 30 }); });
    S.sig.forEach((l, i) => { const k = t > 30.6 && t < 40.6 ? sstep(.9, 1.8, zMonde(i)) * pulse(t, 30.9, 31.3, 39.9, 40.3) : 0;
      l.suivre(toW(S.ilot[i], 0, 2.25, 0), camera, k, { ech: .8 + .2 * clamp(k) }); });
    // bandeau de l'îlot présenté : le précédent a fini de sortir (b + .15) avant que le suivant n'entre (a - .2)
    S.carte.forEach((c, i) => { let k = 0, dy = 0;
      FOCUS.forEach(([a, b, j]) => { if (j !== i) return; const e = sstep(a - .2, a + .15, t), s = sstep(b - .15, b + .15, t); const w = e * (1 - s); if (w > k) { k = w; dy = -(1 - e) * 24 - s * 16; } });
      c.voir(k, { dy }); });
    ctx.ov.intro(t);
  },
};
