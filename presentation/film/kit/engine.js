// kit/engine.js — moteur commun à scene.html (une scène, rendu MP4) et index.html (lecteur du site).
// Contrat d'une scène (scenes/<id>.js) :
//   export default {
//     id: 'S4',
//     build(ctx)      // crée TOUT une seule fois ; doit renseigner ctx.scene et ctx.camera (cf. core.makeStage)
//     update(t, ctx)  // pose la scène à l'instant t (secondes, temps local de scène) : uniquement des transforms/opacités
//   }
// ctx = { film, id, fiche (titre, durées), duree (= durée 5 min), pal (palette active), ov (Overlay de la scène),
//         renderer, scene, camera, S: {} (rangement libre pour les objets de la scène) }
import * as THREE from 'three';
import { usePalette, PAL } from './palette.js';
import { makeRenderer, fontsReady, W, H, clamp, sstep, easeOut, prog } from './core.js';
import { Overlay, prechargerLogos } from './overlay.js';
import { FILMS, ficheScene } from '../data/films.js';
import { PRETES } from '../scenes/manifest.js';

/** Met le plateau 1920×1080 à l'échelle de la fenêtre (bandes si besoin). Retourne l'échelle courante. */
export function ajusterPlateau(stage) {
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(innerHeight - H * s) / 2}px) scale(${s})`; stage.dataset.echelle = s; };
  addEventListener('resize', fit); fit();
}

/** Prépare la page : palette du film, polices, logos, renderer. Retour : { renderer, film, stage }. */
export async function preparer(filmId, o = {}) {
  const film = FILMS[filmId]; if (!film) throw new Error('film inconnu : ' + filmId);
  usePalette(film.palette);
  const stage = document.getElementById('stage'); stage.style.setProperty('--fond', PAL.css.fond); document.body.style.background = o.fondPage ?? '#000';
  ajusterPlateau(stage);
  await Promise.all([fontsReady(), prechargerLogos()]);
  const renderer = makeRenderer(document.getElementById('c'), { pixelRatio: o.pixelRatio ?? 1 });
  return { renderer, film, stage };
}

/** Scène « carton » provisoire : titre de la scène sur fond de charte (pour les scènes pas encore écrites). */
const carton = (fiche) => ({
  id: fiche.id, carton: true,
  build(ctx) { ctx.scene = new THREE.Scene(); ctx.scene.background = new THREE.Color(PAL.nuit2); ctx.camera = new THREE.PerspectiveCamera(30, W / H, .1, 10);
    ctx.S.c = ctx.ov.carton(`${fiche.etiquette || fiche.id} · ${fiche.moment}`, fiche.titre); ctx.ov.badge(); },
  update(t, ctx) { ctx.S.c.voir(1); ctx.S.c.barre.style.transform = `scaleX(${(.25 + .75 * easeOut(prog(t, .2, 1.2)) + .04 * Math.sin(t * 1.3)).toFixed(4)})`; ctx.ov._std.badge.entre(t, .1, .5, -20); },
});

/** Charge et construit une scène. o: { carton: forcer le carton }. Retour : instance { id, fiche, ctx, root (calque), update(t), provisoire }. */
export async function creerScene(filmId, id, renderer, o = {}) {
  const fiche = ficheScene(filmId, id); if (!fiche) throw new Error(`scène inconnue : ${filmId}/${id}`);
  let mod = null;
  if (!o.carton && (PRETES.includes(fiche.id) || o.essayer)) {
    try { mod = (await import(`../scenes/${fiche.id}.js`)).default; }
    catch (e) { if (PRETES.includes(fiche.id)) throw e; console.warn(`scène ${fiche.id} absente : carton provisoire`); }
  }
  const provisoire = !mod; if (!mod) mod = carton(fiche);
  const root = document.createElement('div'); root.className = 'ov'; root.dataset.scene = fiche.id; document.getElementById('calques').appendChild(root);
  const ctx = { film: filmId, id: fiche.id, fiche, duree: fiche.duree5, pal: PAL, ov: new Overlay(root), renderer, scene: null, camera: null, S: {} };
  await mod.build(ctx);
  if (!ctx.scene || !ctx.camera) throw new Error(`scène ${fiche.id} : build(ctx) doit renseigner ctx.scene et ctx.camera`);
  const inst = { id: fiche.id, fiche, ctx, root, provisoire, update: (t) => mod.update(Math.max(0, t), ctx) };
  inst.update(0); renderer.compile(ctx.scene, ctx.camera);
  inst.stats = () => { renderer.info.reset(); renderer.render(ctx.scene, ctx.camera); const i = renderer.info.render; return { triangles: i.triangles, appels: i.calls }; }; // budget perf (ombres comprises)
  return inst;
}

/** Rend une instance dans la cible courante (écran si target = null). */
export function rendre(renderer, inst, target = null) { renderer.setRenderTarget(target); renderer.render(inst.ctx.scene, inst.ctx.camera); }

/** Fondu enchaîné GPU : A à l'écran, B dans une texture, puis B par-dessus avec l'opacité `mix`. */
export class Fondu {
  constructor(renderer) {
    this.r = renderer; const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { samples: 4, type: THREE.HalfFloatType, depthBuffer: true });
    this.mat = new THREE.MeshBasicMaterial({ map: this.rt.texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.quad); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  taille() { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); this.rt.setSize(s.x, s.y); }
  /** Rend A puis B fondu (mix 0 → A seul, 1 → B seul). Règle aussi l'opacité des calques de texte. */
  rendre(A, B, mix) {
    mix = clamp(mix); const r = this.r;
    rendre(r, A, null); rendre(r, B, this.rt);
    r.setRenderTarget(null); this.mat.opacity = mix; const ac = r.autoClear; r.autoClear = false; r.render(this.sc, this.cam); r.autoClear = ac;
    A.root.style.opacity = (1 - mix).toFixed(4); B.root.style.opacity = mix.toFixed(4);
  }
}
export { THREE, PAL, sstep };
