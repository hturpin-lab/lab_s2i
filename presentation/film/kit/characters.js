// kit/characters.js — lycéen·nes low-poly articulé·es + bibliothèque de gestes pilotés par t.
//
// PRINCIPE (à chaque image, dans update(t)) :
//   el.pose(t, { x, z, ry })      // 1. remise à zéro : place le personnage, respiration, bras au repos, tête droite
//   el.pencher(.2)                 // 2. (option) posture du buste — AVANT les gestes des bras
//   el.pointer('d', cible, w)      // 3. gestes : chacun a un poids w (0..1) → on les fond avec pulse()/sstep()
//   el.regarder(cible, w)
//   el.fin()                       // 4. OBLIGATOIRE : résout les bras (cinématique inverse) et la tête
// Côtés : 'd' = main droite du personnage, 'g' = main gauche. Le personnage regarde vers +z local.
// Aucun état caché entre deux images : la pose ne dépend que de t → déterministe, seek() dans le désordre possible.
import * as THREE from 'three';
import { PAL, COMMUN } from './palette.js';
import { TAU, clamp, lerp, sstep, mat, mesh, box, cyl, ico, sph, prng } from './core.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const lerpAngle = (a, b, u) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * u; };

export const COIFFURES = ['afro', 'queue', 'chignon', 'frange', 'court', 'tresses', 'carre'];

/** Crée un·e élève.
 *  o: { parent (scene/groupe), peau: clé de COMMUN.peaux ou hex, cheveux: clé de COMMUN.cheveux ou hex,
 *       coiffure: 'afro'|'queue'|'chignon'|'frange'|'court'|'tresses'|'carre', fille: bool,
 *       haut, bas, chaussures (hex ; par défaut dans la palette), capuche, bande (hex : bande colorée sur le haut),
 *       casque (hex : casque audio autour du cou… sur la tête), lunettes, manchesCourtes, taille=1 (échelle), graine (clignements) }
 *  Retour : objet « élève » avec les gestes ci-dessous. */
export function eleve(o = {}) {
  const peauC = typeof o.peau === 'number' ? o.peau : COMMUN.peaux[o.peau || 'dore'];
  const chevC = typeof o.cheveux === 'number' ? o.cheveux : COMMUN.cheveux[o.cheveux || 'noir'];
  const skin = mat(peauC), top = mat(o.haut ?? PAL.habits[0]), pants = mat(o.bas ?? PAL.pantalons[0]), shoes = mat(o.chaussures ?? PAL.clair), hairM = mat(chevC, { roughness: .9 });
  const girl = !!o.fille, K = o.taille ?? (girl ? .96 : 1);
  const root = new THREE.Group(); root.scale.setScalar(K); if (o.parent) o.parent.add(root);
  const HIP = .8;
  const pelvis = new THREE.Group(); pelvis.position.y = HIP; root.add(pelvis);
  mesh(box(.3, .16, .19), pants, 0, .02, 0, pelvis);
  const legs = [];
  [-1, 1].forEach(s => { const hip = new THREE.Group(); hip.position.set(s * .085, 0, 0); pelvis.add(hip);
    mesh(cyl(.078, .066, .4, 6), pants, 0, -.2, 0, hip);
    const knee = new THREE.Group(); knee.position.y = -.4; hip.add(knee);
    mesh(cyl(.064, .052, .36, 6), pants, 0, -.18, 0, knee);
    mesh(box(.11, .07, .21), shoes, 0, -.37, .045, knee);
    legs.push({ hip, knee }); });
  const spine = new THREE.Group(); spine.position.y = .07; pelvis.add(spine);
  const torsoG = cyl(girl ? .175 : .2, girl ? .165 : .17, .5, 7); torsoG.scale(1, 1, .7);
  mesh(torsoG, top, 0, .26, 0, spine);
  if (o.capuche) { const hood = mesh(new THREE.TorusGeometry(.105, .045, 5, 9), top, 0, .5, -.075, spine); hood.rotation.x = Math.PI / 2 - .5;
    [-.045, .045].forEach(x => mesh(cyl(.008, .008, .12, 4), mat(PAL.clair), x, .44, .125, spine).castShadow = false); }
  if (o.bande) mesh(box(.29, .035, .22), mat(o.bande), 0, .33, 0, spine).castShadow = false;
  mesh(cyl(.055, .06, .1, 6), skin, 0, .54, 0, spine);
  // bras : 2 os (épaule → coude → main)
  const arms = {};
  [-1, 1].forEach(s => { const sh = new THREE.Group(); sh.position.set(s * (girl ? .215 : .235), .45, 0); spine.add(sh);
    mesh(sph(.066, 6, 4), top, 0, 0, 0, sh); mesh(cyl(.062, .055, .3, 6), top, 0, -.15, 0, sh);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el);
    mesh(cyl(.053, .045, .29, 6), o.manchesCourtes ? skin : top, 0, -.145, 0, el);
    if (o.manchesCourtes) mesh(cyl(.064, .064, .07, 6), top, 0, .02, 0, el).scale.set(.95, 1, .95);
    const hand = mesh(ico(.058, 0), skin, 0, -.33, 0, el); hand.scale.set(1, 1.2, .72);
    const finger = mesh(cyl(.014, .012, .1, 5), skin, 0, -.4, 0, el); finger.visible = false; finger.castShadow = false;
    arms[s > 0 ? 'g' : 'd'] = { sh, el, L1: .3, L2: .32, side: s, finger, hand, tgt: null, pole: new THREE.Vector3(s * .6, -.5, -.4), ouvert: 0, doigt: 0 }; });
  // tête
  const headP = new THREE.Group(); headP.position.y = .58; headP.rotation.order = 'YXZ'; spine.add(headP);
  const head = new THREE.Group(); head.position.y = .17; headP.add(head);
  const hg = ico(.165, 1); hg.scale(.96, 1.06, 1); mesh(hg, skin, 0, 0, 0, head);
  [-1, 1].forEach(s => mesh(ico(.035, 0), skin, s * .158, -.01, -.01, head));
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x15202e, roughness: .3 });
  const eyes = [-1, 1].map(s => { const e = mesh(sph(.021, 8, 6), eyeM, s * .058, -.005, .145, head); e.scale.set(1, 1.25, .6); e.castShadow = false;
    const hl = mesh(sph(.006, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .058 + .006, .004, .158, head); hl.castShadow = false; return [e, hl]; });
  const browM = mat(o.sourcils ?? chevC);
  const brows = [-1, 1].map(s => { const b = mesh(box(.05, .011, .012), browM, s * .062, .052, .148, head); b.rotation.z = s * .05; b.castShadow = false; return b; });
  const mouth = mesh(new THREE.TorusGeometry(.026, .0065, 4, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a2a22 }), 0, -.062, .148, head);
  mouth.rotation.z = Math.PI; mouth.castShadow = false;
  mesh(new THREE.TetrahedronGeometry(.018, 0), skin, 0, -.022, .16, head).castShadow = false;
  // ---- cheveux
  const capG = new THREE.SphereGeometry(.172, 10, 7, 0, TAU, 0, 1.6); capG.scale(.99, 1.07, 1.03);
  const cap = mesh(capG, hairM, 0, .004, -.006, head); cap.rotation.x = -.45;
  const st = o.coiffure || 'court';
  if (st === 'afro') { const R = prng(3);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, pol = .25 + (i / 16) * 1.05, r = .172;
      const c = mesh(ico(.034 + R() * .012, 0), hairM, Math.sin(pol) * Math.sin(a) * r, Math.cos(pol) * r * 1.07 + .01, Math.sin(pol) * Math.cos(a) * r - .025, head);
      if (Math.sin(pol) * Math.cos(a) > .1 && Math.cos(pol) < .55) c.visible = false; } }
  if (st === 'queue') { mesh(ico(.03, 0), mat(PAL.primaire), 0, .07, -.175, head);
    const pt = mesh(ico(.075, 1), hairM, 0, -.1, -.2, head); pt.scale.set(.8, 2.1, .75); pt.rotation.x = .25;
    [-1, 1].forEach(s => { mesh(box(.05, .16, .09), hairM, s * .158, 0, .03, head).rotation.z = s * .08; }); }
  if (st === 'chignon') { mesh(ico(.1, 0), hairM, 0, .19, -.07, head);
    const sc = mesh(new THREE.TorusGeometry(.06, .016, 4, 10), mat(PAL.accent), 0, .135, -.06, head); sc.rotation.x = Math.PI / 2 + .5;
    [-1, 1].forEach(s => mesh(ico(.05, 0), hairM, s * .15, .02, -.04, head)); }
  if (st === 'frange') { const f = mesh(ico(.09, 0), hairM, .035, .125, .085, head); f.scale.set(1.5, .55, .9); f.rotation.set(-.3, .2, -.25);
    mesh(ico(.08, 0), hairM, -.06, .14, .05, head).scale.set(1.3, .6, 1); }
  if (st === 'court') { const f = mesh(box(.24, .05, .16), hairM, 0, .15, .03, head); f.rotation.x = -.15;
    [-1, 1].forEach(s => mesh(box(.03, .09, .12), hairM, s * .16, .05, -.02, head)); }
  if (st === 'tresses') { const R = prng(9); const perle = mat(PAL.accent);
    mesh(box(.22, .04, .1), hairM, 0, .155, .06, head).rotation.x = -.2;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.12 + i / 8 * .76) + Math.PI / 2 + Math.PI / 2; const L = .26 + R() * .06;
      const x = Math.cos(a) * .165, z = Math.sin(a) * .15 - .02; if (z > .06) continue;
      mesh(cyl(.017, .014, L, 5), hairM, x, .02 - L / 2, z, head); mesh(sph(.02, 5, 4), perle, x, .02 - L, z, head).castShadow = false; } }
  if (st === 'carre') { mesh(box(.33, .2, .1), hairM, 0, -.06, -.13, head);
    [-1, 1].forEach(s => mesh(box(.06, .24, .2), hairM, s * .16, -.05, -.02, head));
    const f = mesh(box(.3, .06, .08), hairM, 0, .13, .1, head); f.rotation.x = -.35; }
  if (o.casque) { const hp = mesh(new THREE.TorusGeometry(.19, .018, 5, 12, Math.PI), mat(o.casque), 0, .0, 0, head);
    [-1, 1].forEach(s => mesh(cyl(.05, .05, .035, 8), mat(COMMUN.pneu), s * .185, -.01, 0, head).rotation.z = Math.PI / 2); void hp; }
  if (o.lunettes) { const gm = mat(COMMUN.pneu);
    [-1, 1].forEach(s => { mesh(new THREE.TorusGeometry(.036, .007, 4, 10), gm, s * .058, -.005, .162, head).castShadow = false; });
    mesh(box(.04, .008, .008), gm, 0, 0, .168, head).castShadow = false; }

  // =========================================================== API de pose
  const G = o.graine ?? (peauC % 97) / 97 * 3 + (st.length % 5) * .7; // décalage des clignements / balancements
  const E = { root, pelvis, spine, headP, head, arms, legs, eyes, brows, mouth, o, K, _look: null, _nod: 0, _yawMax: 1.25 };
  const bras = (c) => arms[c === 'g' ? 'g' : 'd'];
  const local = (x, y, z) => { spine.updateWorldMatrix(true, false); return new THREE.Vector3(x, y, z).applyMatrix4(spine.matrixWorld); };
  /** Point monde exprimé dans le repère du buste (x>0 = gauche du personnage, y vers le haut, z devant). */
  E.local = local;
  /** Position monde de la tête (ancre de bulle). */
  E.tete = () => head.getWorldPosition(new THREE.Vector3());
  /** Position monde d'une main (après fin()). */
  E.mainW = (c) => { const a = bras(c); a.el.updateWorldMatrix(true, false); return new THREE.Vector3(0, -.33, 0).applyMatrix4(a.el.matrixWorld); };
  const repos = (a) => local(a.side * .27, -.05, .08);

  /** 1. Remise à zéro + placement. p: { x, z, y=0, ry=0, calme=1 (amplitude du balancement) } */
  E.pose = (t, p = {}) => {
    const c = p.calme ?? 1; const sway = Math.sin(t * 1.57 + G * 3) * .012 * c;
    root.position.set((p.x ?? 0) + sway, p.y ?? 0, p.z ?? 0); root.rotation.set(0, p.ry ?? 0, 0);
    pelvis.position.y = HIP; pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0); spine.scale.y = 1 + Math.sin(t * 2.36 + G) * .006; // respiration
    legs.forEach(l => { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); });
    for (const k of ['d', 'g']) { const a = arms[k]; a.tgt = null; a.pole.set(a.side * .6, -.5, -.4); a.ouvert = 0; a.doigt = 0; }
    E._look = null; E._nod = 0; E._yawMax = 1.25; headP.rotation.set(0, 0, 0);
    E.sourire(0); E.cligner(t);
    return E;
  };
  /** Penche le buste (rad) : avant>0 = vers l'avant, cote = inclinaison latérale, vrille = torsion. À appeler avant les gestes des bras. */
  E.pencher = (avant = 0, cote = 0, vrille = 0) => { spine.rotation.set(avant, vrille, cote); return E; };
  /** Tourne tout le corps vers une cible monde (w = part du chemin depuis l'orientation donnée à pose()). */
  E.tournerVers = (cible, w = 1) => { const a = Math.atan2(cible.x - root.position.x, cible.z - root.position.z); root.rotation.y = lerpAngle(root.rotation.y, a, w); return E; };
  /** Amène une main vers un point monde (w : fondu depuis la position courante/repos). pole : direction du coude (repère buste). */
  E.main = (c, cible, w = 1, pole) => { const a = bras(c); if (w <= 0) return E; const base = a.tgt || repos(a); a.tgt = base.lerp(cible, clamp(w)); if (pole) a.pole.lerp(pole, clamp(w)); return E; };
  /** Pointe une cible monde du doigt (le bras se tend vers elle). */
  E.pointer = (c, cible, w = 1) => { const a = bras(c); E.main(c, cible, w, new THREE.Vector3(a.side * .6, -.5, -.4)); a.doigt = Math.max(a.doigt, w); return E; };
  /** Main ouverte levée vers un point de rencontre (tope-là). */
  E.topeLa = (c, point, w = 1) => { const a = bras(c); E.main(c, point, w, new THREE.Vector3(a.side * .7, -.4, -.3)); a.ouvert = Math.max(a.ouvert, w); return E; };
  /** Lève le poing (victoire). h : hauteur relative. */
  E.poing = (c, w = 1, h = 1) => { const a = bras(c); return E.main(c, local(a.side * .42, .98 * h, .12), w, new THREE.Vector3(a.side * .8, -.3, -.2)); };
  /** Main sur la hanche. */
  E.hanche = (c, w = 1) => { const a = bras(c); return E.main(c, local(a.side * .24, .02, .06), w, new THREE.Vector3(a.side * .8, -.2, -.4)); };
  /** Bras levé qui salue (agite la main). */
  E.saluer = (c, t, w = 1) => { const a = bras(c); a.ouvert = Math.max(a.ouvert, w); return E.main(c, local(a.side * (.5 + .1 * Math.sin(t * 9)), .95, .15), w, new THREE.Vector3(a.side * .8, -.3, -.2)); };
  /** Applaudit (les deux mains devant la poitrine). */
  E.applaudir = (t, w = 1) => { const e = .035 + .05 * Math.abs(Math.sin(t * 11)); E.main('d', local(-e, .32, .28), w); E.main('g', local(e, .32, .28), w); arms.d.ouvert = arms.g.ouvert = w; return E; };
  /** Tape au clavier d'un portable (props.portable) : deux mains sur le clavier + regard vers l'écran. */
  E.taper = (pc, t, w = 1) => { if (w <= 0) return E;
    const kb = (s, k) => pc.root.localToWorld(pc.touche(s, .018 * Math.max(0, Math.sin(TAU * t * 3 + k)), .02 * Math.sin(t * 2.3 + k)));
    pc.root.updateWorldMatrix(true, false);
    // la main « droite » du personnage est du côté -x du portable quand il lui fait face
    E.main('d', kb(1, 0), w, new THREE.Vector3(-.6, -.5, -.6)); E.main('g', kb(-1, 1.9), w, new THREE.Vector3(.6, -.5, -.6));
    return E.regarder(pc.ecranCentre(), w); };
  /** Regarde une cible monde (tête seule, limitée à ±yawMax). */
  E.regarder = (cible, w = 1, yawMax) => { if (w <= 0) return E; const base = E._look || local(0, .78, 3); E._look = base.lerp(cible, clamp(w)); if (yawMax) E._yawMax = yawMax; return E; };
  /** Hoche la tête (oui). */
  E.hocher = (t, w = 1, f = 2.2) => { E._nod += Math.sin(t * TAU * f) * .16 * w + .05 * w; return E; };
  /** Sourire 0..1 (bouche qui s'élargit). */
  E.sourire = (k) => { mouth.scale.set(1 + k * .35, 1 + k * .6, 1); brows.forEach(b => { b.position.y = .052 + k * .008; }); return E; };
  /** Clignement automatique déterministe (appelé par pose). */
  E.cligner = (t) => { const p = ((t + G * 1.37) % 3.4 + 3.4) % 3.4; const d = Math.abs(p - .2); const s = d < .09 ? .12 + d / .09 * .88 : 1;
    eyes.forEach(([e, hl]) => { e.scale.y = 1.25 * s; hl.visible = s > .5; }); return E; };
  /** Assis·e sur un siège de hauteur h (m) : bassin posé, cuisses à l'horizontale. */
  E.asseoir = (h = .6) => { pelvis.position.y = (h + .06) / K + .0; legs.forEach((l, i) => { l.hip.rotation.x = -Math.PI / 2 + .1; l.knee.rotation.x = Math.PI / 2 - .05 + i * .1; l.hip.rotation.z = (i ? -1 : 1) * .06; }); return E; };
  /** Petit saut de joie : k = 0..1..0 (utiliser Math.sin(prog*PI)). */
  E.sauter = (k, h = .05) => { root.position.y += k * h; legs.forEach(l => { l.hip.rotation.x = -k * .25; l.knee.rotation.x = k * .5; }); return E; };
  /** Marche de `de` [x,z] à `a` [x,z] entre t0 et t1 (remplace la position de pose() ; orientation dans le sens de la marche,
   *  puis vers ryFin à l'arrivée si fourni). Avant t0 : immobile en `de` ; après t1 : immobile en `a`. Retourne la progression 0..1. */
  E.marcher = (t, m) => { const u = sstep(m.t0, m.t1, t); const dx = m.a[0] - m.de[0], dz = m.a[1] - m.de[1]; const dist = Math.hypot(dx, dz);
    const lin = clamp((t - m.t0) / (m.t1 - m.t0)); const act = Math.sin(lin * Math.PI) > 0 ? Math.min(1, Math.sin(lin * Math.PI) * 4) : 0;
    root.position.x = lerp(m.de[0], m.a[0], u); root.position.z = lerp(m.de[1], m.a[1], u);
    const cap = Math.atan2(dx, dz); const fin = m.ryFin ?? cap, deb = m.ryDebut ?? cap;
    root.rotation.y = lerpAngle(lerpAngle(deb, cap, sstep(0, .15, lin)), fin, sstep(.85, 1, lin));
    const ph = u * dist / (.62 * K) * Math.PI; // un pas ≈ 62 cm
    legs.forEach((l, i) => { const a = Math.sin(ph + i * Math.PI) * act; l.hip.rotation.x = -a * .5; l.knee.rotation.x = Math.max(0, Math.cos(ph + i * Math.PI)) * .7 * act; });
    root.position.y += Math.abs(Math.sin(ph)) * .02 * act;
    const sw = Math.sin(ph) * .16 * act; arms.d.tgt = local(-.27, -.05, .08 + sw); arms.g.tgt = local(.27, -.05, .08 - sw);
    return u; };
  /** 4. Résolution finale : bras (IK 2 os), doigts, tête. À appeler une fois, en dernier. */
  E.fin = () => {
    for (const k of ['d', 'g']) { const a = arms[k]; solveArm(a, a.tgt || repos(a), a.pole);
      const op = 1 + .35 * a.ouvert; a.hand.scale.set(op, 1.2 * op, .72); a.finger.visible = a.doigt > .05; a.finger.scale.setScalar(.2 + .8 * a.doigt); }
    if (E._look) { spine.updateWorldMatrix(true, false); _m.copy(spine.matrixWorld).invert();
      const T = E._look.clone().applyMatrix4(_m).sub(new THREE.Vector3(0, headP.position.y + .17, 0));
      const yaw = clamp(Math.atan2(T.x, T.z), -E._yawMax, E._yawMax), pitch = clamp(Math.atan2(-T.y, Math.hypot(T.x, T.z)), -.5, .75);
      headP.rotation.set(pitch + E._nod, yaw, 0); } else headP.rotation.set(E._nod, 0, 0);
    root.updateMatrixWorld(true);
    return E;
  };
  E.pose(0).fin();
  return E;
}

/** IK 2 os : amène la main du bras vers targetW (monde), coude orienté vers `pole` (repère du buste). */
export function solveArm(arm, targetW, pole) {
  const parent = arm.sh.parent; parent.updateWorldMatrix(true, false);
  _m.copy(parent.matrixWorld).invert();
  const T = targetW.clone().applyMatrix4(_m), S = arm.sh.position.clone();
  const d = T.clone().sub(S); let D = d.length(); d.normalize();
  const L1 = arm.L1, L2 = arm.L2; D = clamp(D, Math.abs(L1 - L2) + .02, (L1 + L2) * .995);
  const A = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
  const n = pole.clone(); n.sub(d.clone().multiplyScalar(n.dot(d))); if (n.lengthSq() < 1e-6) n.set(0, 0, -1); n.normalize();
  const u = d.clone().multiplyScalar(Math.cos(A)).add(n.multiplyScalar(Math.sin(A)));
  arm.sh.quaternion.setFromUnitVectors(DOWN, u);
  const E = S.clone().add(u.clone().multiplyScalar(L1)), Tc = S.clone().add(d.clone().multiplyScalar(D));
  const f = Tc.sub(E).normalize().applyQuaternion(_q.copy(arm.sh.quaternion).invert());
  arm.el.quaternion.setFromUnitVectors(DOWN, f);
}

/** Distribution type : 6 élèves variés (3 filles, 3 garçons, carnations et coiffures différentes).
 *  casting(i) renvoie des options prêtes pour eleve() — les couleurs d'habits suivent la palette active. */
export function casting(i) {
  const C = [
    { peau: 'ebene', cheveux: 'noir', coiffure: 'afro', capuche: true, haut: PAL.habits[0], bas: PAL.pantalons[0], chaussures: PAL.clair },
    { peau: 'dore', cheveux: 'brunFonce', coiffure: 'queue', fille: true, haut: PAL.habits[1], bas: PAL.pantalons[1], chaussures: PAL.neutre },
    { peau: 'brun', cheveux: 'brunFonce', coiffure: 'chignon', fille: true, manchesCourtes: true, haut: PAL.habits[2], bas: PAL.pantalons[2], chaussures: PAL.clair },
    { peau: 'clair', cheveux: 'chatain', coiffure: 'frange', lunettes: true, manchesCourtes: true, bande: PAL.accent, haut: PAL.habits[3], bas: PAL.pantalons[3], chaussures: PAL.primaire },
    { peau: 'caramel', cheveux: 'noir', coiffure: 'tresses', fille: true, haut: PAL.habits[4], bas: PAL.pantalons[4 % PAL.pantalons.length], chaussures: PAL.vif },
    { peau: 'beige', cheveux: 'noir', coiffure: 'court', haut: PAL.habits[5], bas: PAL.pantalons[0], chaussures: PAL.clair, manchesCourtes: true },
    { peau: 'fonce', cheveux: 'brun', coiffure: 'carre', fille: true, lunettes: true, haut: PAL.habits[6 % PAL.habits.length], bas: PAL.pantalons[1], chaussures: PAL.clair },
  ];
  return { ...C[((i % C.length) + C.length) % C.length] };
}
