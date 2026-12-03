// SI · S2 « Comprendre comment ça marche… pour le rendre meilleur » — 30 s (5 min) · 20 s (3 min) · 10 s (90 s)
// Un drone vole mal ; on l'ouvre (vue éclatée) : capteurs, carte programmée, batterie, moteurs ; flux d'énergie (jaune)
// et d'information (bleu) qui circulent. Une élève remplace l'hélice tordue : le drone redécolle, stable.
// Découpage :
//   0 –  1,8 s  le drone vacille au-dessus de la table (« ? ») ; 1,3 → 2,3 il s'ouvre en l'air
//   2 –  5,4    étiquettes qui suivent les pièces ; flux énergie / information ; légende
//   4,7 –  8    l'hélice avant droite clignote (tordue) ; l'élève la remplace par une neuve (gros plan)
//   7,0         2e ligne du titre « …pour le rendre meilleur »
//   8 – 10      réassemblage, redécollage, vol stable, « Plus stable ! », joie          ← coupe 90 s à 10 s
//  10 – 14,4    gros plan portable : courbe d'inclinaison avant (oscille) / après (plate)
//  14,4 – 20    le drone fait le tour de la table, tranquille ; il revient se placer     ← coupe 3 min à 20 s
//  20 – 30,6    il se rouvre en vol, tourne lentement, flux et étiquettes qui suivent ; caméra en orbite
import { THREE, TAU, clamp, lerp, sstep, pulse, prog, pop, backOut, smoother, v3, toW, mat, mesh, box, cyl, group, makeStage, camShots, camDrift, noShadow } from '../kit/core.js';
import { PAL, COMMUN } from '../kit/palette.js';
import { salle } from '../kit/env.js';
import { table, drone, portable, carnet, tasse } from '../kit/props.js';
import { eleve } from '../kit/characters.js';
import { bulle, pastille, eclat } from '../kit/bubbles.js';
import { fluxTex, fluxMat, flux } from '../kit/extra/s123_blueprint.js';
import { ecranCourbes } from '../kit/extra/s123_blueprint.js';
import { ecranCode } from '../kit/props.js';

const rampe = (x, a) => { if (x <= 0) return 0; if (x >= a) return a / 2 + (x - a); const u = x / a; return a * (u * u * u - u * u * u * u / 2); };
const CENTRE = [0, 1.15, -.35], ECH = 1.8;

export default {
  id: 'S2',

  build(ctx) {
    Object.assign(ctx, makeStage({ fov: 30, fog: [12, 26], ombre: { aire: 3.8, cible: [0, .8, -.4] } }));
    const { scene } = ctx; const S = ctx.S;
    salle(scene, { plante: true });

    // ---- table, portable, petits objets
    S.table = table({ parent: scene, x: 0, z: -.35, w: 2.3, d: 1.15 });
    const sur = S.sur = group(scene, 0, .78, -.35);
    S.pc = portable({ parent: sur, x: -.86, z: .05, ry: -Math.PI / 2 + .25, ecran: ecranCode });
    carnet({ parent: sur, x: -.35, z: .32, ry: .3, echelle: .8 }); tasse({ parent: sur, x: -.6, z: -.38 });
    // bac des pièces (où va l'hélice tordue) + hélice neuve posée sur la table
    mesh(box(.3, .06, .22), mat(PAL.neutre), .78, .03, -.36, sur); mesh(box(.27, .01, .19), mat(0x2b3a4f), .78, .061, -.36, sur).castShadow = false;
    S.posBac = v3(.78, .78 + .08, -.35 - .36); S.posNeuve = v3(.72, .78 + .02, -.35 + .3);
    const pale = (couleur) => { const g = group(scene); g.scale.setScalar(ECH);
      mesh(box(.22, .004, .024), mat(couleur, { roughness: .5 }), 0, 0, 0, g); mesh(cyl(.012, .012, .014, 6), mat(PAL.accent), 0, 0, 0, g); return noShadow(g); };
    S.neuve = pale(PAL.accent); S.vieille = pale(COMMUN.rouge); S.vieille.children[0].rotation.x = .3;

    // ---- le drone (grand modèle), flux dans son repère
    S.D = drone({ parent: scene, echelle: ECH, envergure: .5 }); S.D.root.position.set(...CENTRE);
    S.paleD = S.D.parts.helices[0]; S.paleM = S.paleD.children[0].material;
    const R = S.D.root; S.texE = fluxTex(PAL.accent); S.texI = fluxTex(PAL.ecranTrait);
    S.matE = fluxMat(S.texE); S.matI = fluxMat(S.texI);
    const M = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => [sx, sz]);
    S.flux = [];
    M.forEach(([sx, sz]) => S.flux.push(flux(R, [[sx * .03, -.16, sz * .03], [sx * .2, -.12, sz * .2], [sx * .36, .03, sz * .36], [sx * .4, .085, sz * .4]], .008, S.matE)));
    S.flux.push(flux(R, [[.03, -.15, .0], [.045, -.02, .02], [.03, .11, .0]], .008, S.matE));
    S.flux.push(flux(R, [[0, -.12, .33], [0, .0, .25], [0, .1, .08], [0, .115, .03]], .008, S.matI));
    M.forEach(([sx, sz]) => S.flux.push(flux(R, [[sx * .05, .125, sz * .05], [sx * .22, .2, sz * .22], [sx * .38, .15, sz * .38], [sx * .4, .135, sz * .4]], .008, S.matI)));

    // ---- élèves
    S.F = eleve({ parent: scene, peau: 'beige', cheveux: 'auburn', coiffure: 'carre', fille: true, haut: PAL.habits[1], bas: PAL.pantalons[2], chaussures: PAL.vif });
    S.G = eleve({ parent: scene, peau: 'ebene', cheveux: 'noir', coiffure: 'tresses', capuche: true, haut: PAL.habits[5], bas: PAL.pantalons[1], chaussures: PAL.clair });
    S.baseF = { x: 1.5, z: .55, ry: -1.4 }; S.baseG = { x: -1.5, z: -.6, ry: 1.25 };

    // ---- bulles, pastilles
    S.q = bulle(scene, 'question'); S.ex = bulle(scene, 'exclamation');
    S.ok = pastille(scene, 'Plus stable !', { largeur: 1.15 }); S.eclat = eclat(scene); S.eclat2 = eclat(scene);

    // ---- tour de table (14,4 → 19,4 s)
    S.tour = new THREE.CatmullRomCurve3([[0, 1.35, -.35], [.9, 1.5, -.75], [.6, 1.62, -1.45], [-.5, 1.62, -1.4], [-.95, 1.52, -.7], [-.55, 1.45, .05], [.2, 1.4, .1], [0, 1.35, -.35]].map(p => v3(...p)), false, 'catmullrom', .5);

    // ---- plans
    S.plans = {
      large: { pos: [.55, 1.95, 4.6], look: [.12, 1.0, -.4] }, large2: { pos: [.4, 1.92, 4.3], look: [.12, 1.02, -.4] },
      pale: { pos: [-.65, 1.65, 2.5], look: [.95, 1.3, .2] }, pale2: { pos: [-.5, 1.62, 2.3], look: [.95, 1.32, .2] },
      deco: { pos: [-.05, 2.0, 4.6], look: [.15, 1.12, -.4] },
      pc: { pos: [-1.5, 1.62, .72], look: [-.86, .98, -.3] }, pc2: { pos: [-1.42, 1.58, .62], look: [-.86, .98, -.3] },
      tour: { pos: [.5, 2.25, 5.0], look: [.12, 1.2, -.55] }, tour2: { pos: [.1, 2.2, 4.9], look: [.15, 1.2, -.55] },
      orb: { pos: [0, 2, 5], look: [0, 1.0, -.35] }, // recalculé (orbite)
    };

    // ---- texte : 2e ligne révélée au moment de l'amélioration
    const std = ctx.ov.standard('Comprendre <em>comment ça marche</em>…<br><span class="s2b">…pour le rendre <em class="c">meilleur</em></span>');
    S.l2 = std.titre.el.querySelector('.s2b');
    S.leg = ctx.ov.pastilles([
      { html: '<span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:#FFC21A;margin-right:14px;vertical-align:-2px"></span>Énergie' },
      { html: '<span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:#5fb0ff;margin-right:14px;vertical-align:-2px"></span>Information' },
    ], { left: '96px', top: '64px' });
    const O = S.O = {};
    O.cap = ctx.ov.etiquette('Capteurs', 'accent'); O.carte = ctx.ov.etiquette('Carte programmée', 'accent');
    O.bat = ctx.ov.etiquette('Batterie', 'accent'); O.mot = ctx.ov.etiquette('Moteurs', 'accent');
    Object.values(O).forEach(e => e.css({ fontSize: '40px', padding: '10px 26px' })); S.leg.items.forEach(it => it.css({ fontSize: '40px' }));
  },

  update(t, ctx) {
    const S = ctx.S, { F, G, D, plans, O } = S; const camera = ctx.camera; const R = D.root;

    // ================= drone : vol, éclatement
    const wob = 1 - sstep(1.0, 1.8, t);
    const k = sstep(1.3, 2.3, t) * (1 - sstep(7.95, 8.45, t)) + sstep(20.4, 21.5, t);
    D.eclater(k);
    let pos = v3(...CENTRE), rx = 0, ry = 0, rz = 0;
    pos.y += .1 * wob + Math.sin(t * 6.3) * .06 * wob; pos.x += Math.sin(t * 4.1) * .08 * wob;
    rz = Math.sin(t * 7) * .2 * wob; rx = Math.sin(t * 5.3 + 1) * .14 * wob;
    ry = .32 * Math.sin((t - 2) * .7) * pulse(t, 2.2, 2.8, 4.6, 5.2);
    const leve = sstep(8.3, 9.2, t); pos.y += .2 * leve + Math.sin(t * 2.2) * .012 * leve;
    if (t > 14.4 && t < 19.4) { const u = smoother(prog(t, 14.4, 19.4)); const p = S.tour.getPointAt(u), tg = S.tour.getTangentAt(u); const e = pulse(t, 14.4, 15, 18.8, 19.4);
      pos = p; pos.y += Math.sin(t * 2.2) * .012; ry = Math.atan2(tg.x, tg.z) * e * 0 + (u * TAU) * 1; rx = .12 * e; }
    if (t >= 19.4) ry = TAU + .25 * Math.max(0, t - 20.4);
    R.position.copy(pos); R.rotation.set(rx, ry, rz);
    const ang = 40 * t - 40 * rampe(t - 1.2, .6) + 40 * rampe(t - 8.3, .4) - 40 * rampe(t - 20.2, .5) + 1.5 * t;
    D.helices(ang);
    // hélice tordue (avant droite) → remplacée par la neuve
    const alerte = pulse(t, 4.6, 4.8, 6.0, 6.3);
    S.paleM.color.setHex(t < 6.8 ? COMMUN.rouge : PAL.accent).lerp(new THREE.Color(0xffffff), t < 6.8 ? (.35 - .35 * alerte * (.5 + .5 * Math.sin(t * 16))) : 0);
    S.paleD.children[0].rotation.x = t < 6.8 ? .3 : 0;
    {
      R.updateMatrixWorld(true);
      const slot = toW(R, S.paleD.position.x, S.paleD.position.y, S.paleD.position.z);
      S.slotW = slot;
      // trajet de l'ancienne pale : slot → bac (6,2 → 6,8) ; la neuve : table → slot (7,15 → 7,8)
      const u1 = smoother(prog(t, 6.2, 6.8)), u2 = smoother(prog(t, 7.15, 7.8));
      S.paleD.visible = !(t >= 6.8 && t < 7.8);
      if (t >= 6.2 && t < 6.8) { const p = slot.clone().lerp(S.posBac, u1); p.y += Math.sin(u1 * Math.PI) * .12; S.paleD.position.copy(R.worldToLocal(p)); S.pOld = p; }
      S.vieille.visible = t >= 6.8; S.vieille.position.copy(S.posBac); S.vieille.rotation.y = .5;
      S.neuve.visible = t < 7.8; const pn = S.posNeuve.clone().lerp(slot, u2); pn.y += Math.sin(u2 * Math.PI) * .15; S.neuve.position.copy(pn); S.neuve.rotation.set(0, lerp(.4, ry + ang * 0, u2), 0);
      S.pNew = pn;
    }
    // flux : visibles quand le drone est ouvert
    const fk = pulse(t, 2.4, 2.9, 7.2, 7.7) + sstep(21.2, 21.9, t);
    S.matE.opacity = fk; S.matI.opacity = fk; S.flux.forEach(f => { f.visible = fk > .001; });
    S.texE.offset.x = -t * 1.3; S.texI.offset.x = -t * 1.7;

    // ================= écran du portable
    if (t > 9.8 && t < 20) S.pc.draw(t, { avant: prog(t, 10.5, 11.7), apres: prog(t, 11.9, 13.1) }, ecranCourbes);
    else S.pc.draw(t, { avance: .62, ok: sstep(8.3, 8.6, t) * (t < 9.8 ? 1 : 0) }, ecranCode);

    // ================= élèves
    const joie = pulse(t, 9.0, 9.4, 10.3, 10.9), joie2 = pulse(t, 18.9, 19.3, 20.2, 20.8);
    const droneW = R.position.clone();
    // F : remplace l'hélice
    F.pose(t, S.baseF);
    const prend = pulse(t, 5.6, 6.15, 7.75, 8.15);
    F.pencher(.08 * prend);
    let cible = S.slotW.clone();
    if (t >= 6.2 && t < 6.8) cible = S.pOld.clone(); else if (t >= 6.8 && t < 7.15) cible = S.posNeuve.clone().lerp(S.posBac, 1 - smoother(prog(t, 6.8, 7.15))); else if (t >= 7.15) cible = S.pNew.clone();
    F.main('d', cible.add(v3(.04, .04, .06)), prend);
    F.pointer('d', S.slotW, pulse(t, 4.7, 5.0, 5.4, 5.7)).pointer('g', toW(D.parts.carte), pulse(t, 22.5, 23, 25.5, 26));
    F.poing('d', joie).poing('g', joie, .9).applaudir(t, joie2 * .9).hanche('g', 1 - clamp(joie + joie2 + prend + pulse(t, 22.4, 23, 25.6, 26.2)));
    F.regarder(droneW).regarder(S.slotW, pulse(t, 4.5, 4.9, 5.8, 6.2)).regarder(cible, pulse(t, 5.9, 6.2, 7.8, 8.1)).regarder(S.pc.ecranCentre(), pulse(t, 11.6, 12.2, 13.6, 14.2)).regarder(G.tete(), pulse(t, 13.4, 13.8, 14.3, 14.6));
    F.sauter(Math.sin(prog(t, 9.15, 9.65) * Math.PI)); F.sourire(clamp(joie + joie2 + sstep(7.8, 8.3, t) * .5 + .15)).fin();
    // G : observe, puis montre les courbes sur le portable
    const tape = pulse(t, 9.9, 10.2, 10.5, 10.8);
    G.pose(t, { ...S.baseG, ry: S.baseG.ry + .55 * pulse(t, 9.8, 10.3, 13.3, 13.8) });
    G.pencher(.12 * tape + .03); G.taper(S.pc, t, tape * .9);
    G.pointer('g', toW(D.parts.capteur), pulse(t, 2.6, 3.0, 4.0, 4.4)).pointer('g', toW(D.parts.batterie), pulse(t, 23.5, 24, 26.5, 27));
    G.poing('d', joie).poing('d', joie2, .95).hanche('g', pulse(t, 14.5, 15, 18.5, 19)).main('d', toW(G.spine, -.14, .62, .16), pulse(t, .3, .6, 1.3, 1.7));
    G.regarder(droneW).regarder(S.pc.ecranCentre(), pulse(t, 9.9, 10.3, 13.0, 13.5)).regarder(F.tete(), pulse(t, 13.3, 13.7, 14.3, 14.7)).regarder(S.slotW, pulse(t, 5.8, 6.2, 7.7, 8.1));
    if (t > 12.2 && t < 13.6) G.hocher(t, pulse(t, 12.2, 12.4, 13.4, 13.6));
    G.sauter(Math.sin(prog(t, 9.2, 9.7) * Math.PI)); G.sourire(clamp(joie + joie2 + sstep(12.4, 12.9, t) * (1 - sstep(14, 15, t)) + .1)).fin();

    // ================= caméra
    const az = .55 - .1 * (t - 20.4), cz = CENTRE[2];
    plans.orb.pos = [Math.sin(az) * 4.5, 1.95 + .1 * Math.sin(t * .3), cz + Math.cos(az) * 4.5]; plans.orb.look = [.15, 1.02, cz + .2];
    camShots(camera, t, [[0, plans.large], [5.1, plans.large2], [5.45, plans.pale], [7.8, plans.pale2], [8.1, plans.deco], [9.9, plans.deco], [10.25, plans.pc], [14.1, plans.pc2], [14.45, plans.tour], [19.8, plans.tour2], [20.6, plans.orb], [31, plans.orb]]);
    camDrift(camera, t, .015);

    // ================= bulles, pastilles, étiquettes
    S.q.montrer(t, .2, 1.9, G.tete(), camera, { dx: .3, dy: .36 });
    S.ex.montrer(t, 4.7, 5.9, F.tete(), camera, { dx: -.55, dy: .05 });
    S.ok.montrer(t, 8.9, 10.5, droneW, camera, { dx: 0, dy: .42 });
    S.eclat.jouer(t, 8.4, droneW, 1.2);
    const ek = (t0) => pulse(t, t0, t0 + .35, 5.1, 5.45) + pulse(t, t0 + 19.6, t0 + 19.95, 40, 41);
    O.cap.suivre(toW(D.parts.capteur), camera, ek(2.1), { dx: -60, dy: -40 });
    O.carte.suivre(toW(D.parts.carte, 0, .02, 0), camera, ek(2.35), { dx: 210, dy: -14 });
    O.bat.suivre(toW(D.parts.batterie), camera, ek(2.6), { dx: 110, dy: 75 });
    O.mot.suivre(toW(D.parts.moteurs[3], 0, .03, 0), camera, ek(2.85), { dx: 60, dy: 52 });
    // anti-chevauchement : une étiquette qui en recouvre une autre (déjà placée) descend juste en dessous
    const lab = [[O.carte, ek(2.35)], [O.mot, ek(2.85)], [O.cap, ek(2.1)], [O.bat, ek(2.6)]].filter(([e, k]) => k > .001);
    lab.forEach(([e, k], i) => { const w = e.el.offsetWidth, h = e.el.offsetHeight;
      for (let j = 0; j < i; j++) { const [f] = lab[j]; const fw = f.el.offsetWidth, fh = f.el.offsetHeight;
        if (e.x < f.x + fw + 10 && e.x + w + 10 > f.x && e.y < f.y + fh + 8 && e.y + h + 8 > f.y) {
          if (f.y + fh + 8 + h <= 1080 - 470) e.y = f.y + fh + 8; else e.x = e.x + w / 2 > f.x + fw / 2 ? f.x + fw + 12 : f.x - w - 12; } }
      e.x = clamp(e.x, 40, 1880 - w); e.voir(k); });
    const lk = pulse(t, 2.7, 3.0, 7.3, 7.7) + sstep(21.5, 21.9, t);
    S.leg.cascade(t, 2.7, .25); S.leg.voir(clamp(lk));
    S.l2.style.opacity = sstep(6.95, 7.45, t).toFixed(3);
    ctx.ov.intro(t);
  },
};
