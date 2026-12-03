// kit/overlay.js — calque de texte DOM (1920×1080) piloté par t. Une instance par scène : ctx.ov.
// Règles : lisible à 5 m (titre 96-120 px, rien sous 26 px), jamais coupé (marges 96 px, ajustement automatique),
// toujours un dégradé de lisibilité derrière le texte, AUCUNE transition CSS (tout vient de t → rendu MP4 exact).
//
//   const T = ov.titre('Ensemble, on va <em>plus loin</em>');     // <em> = mot clé souligné en accent ; <em class="c"> = coloré
//   const S = ov.sousTitre(['Projet en équipe', '<b>12 h</b> en 1<sup>re</sup>']);
//   … dans update(t) :  ov.intro(t);   // animation d'entrée standard (bande, badge, titre, soulignement, sous-titre)
//   Tout élément renvoie un « item » : item.voir(k, {dy, dx, ech}) · item.entre(t, t0, d) · item.fenetre(t, t0, t1) · item.place(x, y)
import * as THREE from 'three';
import { PAL } from './palette.js';
import { W, H, clamp, sstep, pulse, easeOut, backOut, prog } from './core.js';

const base = new URL('../assets/logos/', import.meta.url).href;
/** Logos disponibles. REMPLAÇABLES : changer le fichier (même nom) ou le chemin ici.
 *  ⚠ Les logos STI2D (sti2d, i2d, it, 2i2d) ont des textes sombres : TOUJOURS sur plaque claire (automatique dans ov.logo).
 *  'sti2d' = carte claire officielle STI2D | I2D | IT (déjà sur fond clair) : c'est le logo général STI2D. */
export const LOGOS = {
  si: { src: base + 'logo_si.png', plaque: false, ratio: 512 / 482 },
  sti2d: { src: base + 'sti2d_carte.png', plaque: false, ratio: 1935 / 540 },
  sti2dNu: { src: base + 'sti2d.png', plaque: true, ratio: 871 / 453 },
  i2d: { src: base + 'i2d.png', plaque: true, ratio: 292 / 141 },
  it: { src: base + 'it.png', plaque: true, ratio: 248 / 120 },
  '2i2d': { src: base + '2i2d.png', plaque: true, ratio: 407 / 212 },
  mascotte: { src: base + 'mascotte_sti2d.png', plaque: false, ratio: 648 / 684 }, // clin d'œil seulement, ≤ 300 px de haut
};
export const LYCEE = 'Lycée Jean-Claude Fruteau · Saint-Benoît';

/** Précharge les images de logos (le moteur l'attend avant la 1re image : pas de logo manquant dans le MP4). */
export function prechargerLogos() {
  return Promise.all(Object.values(LOGOS).map(l => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = l.src; })));
}

class Item {
  constructor(el) { this.el = el; this._k = -1; this._tr = ''; this.x = 0; this.y = 0; }
  /** Visibilité k (0..1) + décalage (px) et échelle optionnels. */
  voir(k, o = {}) {
    k = clamp(k); const tr = `translate(${(this.x + (o.dx || 0)).toFixed(2)}px,${(this.y + (o.dy || 0)).toFixed(2)}px)` + (o.ech !== undefined ? ` scale(${o.ech.toFixed(4)})` : '') + (o.rot ? ` rotate(${o.rot.toFixed(3)}deg)` : '');
    if (k !== this._k) { this.el.style.opacity = k.toFixed(4); this.el.style.visibility = k <= 0.001 ? 'hidden' : 'visible'; this._k = k; }
    if (tr !== this._tr) { this.el.style.transform = tr; this._tr = tr; }
    return this;
  }
  /** Entrée glissée depuis le bas à t0 (durée d), puis reste affiché. */
  entre(t, t0 = 0, d = .6, dist = 36) { const u = easeOut(prog(t, t0, t0 + d)); return this.voir(u, { dy: (1 - u) * dist }); }
  /** Apparition « pop » (rebond) à t0. */
  pop(t, t0 = 0, d = .45) { const u = prog(t, t0, t0 + d); return this.voir(clamp(u * 3), { ech: .6 + .4 * backOut(u) }); }
  /** Visible entre t0 et t1 (fondus d'entrée/sortie de durée f). */
  fenetre(t, t0, t1, f = .45, dist = 30) { const a = easeOut(prog(t, t0, t0 + f)), b = sstep(t1 - f, t1, t); return this.voir(a * (1 - b), { dy: (1 - a) * dist - b * dist * .5 }); }
  /** Décalage de base en px (ajouté à la position CSS). */
  place(x, y) { this.x = x; this.y = y; this._tr = ''; return this; }
  css(o) { Object.assign(this.el.style, o); return this; }
}

export class Overlay {
  /** root : <div class="ov"> créé par le moteur. */
  constructor(root) {
    this.root = root; const c = PAL.css; const s = root.style;
    for (const [k, v] of Object.entries({ fond: c.fond, fondRGB: c.fondRGB, bandeRGB: c.bandeRGB, texte: c.texte, texte2: c.texte2, accent: c.accent, vif: c.vif, primaire: c.primaire, trait: c.trait, carte: c.carte, encre: c.encre })) s.setProperty('--' + k, v);
    this._std = {};
  }
  _add(cls, html = '', tag = 'div') { const el = document.createElement(tag); el.className = 'ov-item ' + cls; el.innerHTML = html; this.root.appendChild(el); return new Item(el); }

  /** Élément libre. css : objet de styles (left/top/… en px). */
  el(html, css = {}, cls = '') { return this._add(cls, html).css(css); }
  /** Vignette sombre sur les bords (cadre le regard). */
  vignette() { return this._std.vignette = this._add('ov-vignette'); }
  /** Dégradé de lisibilité en bas (ou en haut : {haut:true}). h en px. */
  bande(o = {}) { const b = this._add('ov-bande' + (o.haut ? ' haut' : '')); if (o.h) b.el.style.height = o.h + 'px'; if (!o.haut) this._std.bande = b; return b; }
  /** Badge filière en haut à droite (« Spécialité SI » / « Filière STI2D »). */
  badge(texte = PAL.filiere) { return this._std.badge = this._add('ov-badge', `<i></i>${texte}`); }

  /** Titre principal. html : texte avec <em>mot clé</em> (souligné accent) ou <em class="c">…</em> (coloré accent).
   *  o: { taille=112, pos:'bas'|'haut'|'centre', bas=px depuis le bas (défaut : 92, ou 190 s'il y a un sous-titre : passer sous:true), lignesMax=2 }
   *  Le titre est réduit automatiquement s'il dépasse lignesMax lignes ou la largeur utile (jamais coupé).
   *  item.souligner(k) anime le soulignement (0..1). */
  titre(html, o = {}) {
    const it = this._add('ov-titre', html, 'h1'); const el = it.el; let size = o.taille ?? 112; const pos = o.pos || 'bas';
    if (pos === 'bas') el.style.bottom = (o.bas ?? (o.sous ? 190 : 92)) + 'px';
    else if (pos === 'haut') el.style.top = (o.haut ?? 150) + 'px';
    else { el.style.top = '50%'; el.style.textAlign = 'center'; it.y = 0; el.style.marginTop = '-0.6em'; }
    if (o.centre) el.style.textAlign = 'center';
    el.style.fontSize = size + 'px';
    const max = o.lignesMax ?? 2;
    while (size > 72 && (el.scrollWidth > 1730 || el.offsetHeight > size * 1.04 * max + 8)) { size -= 4; el.style.fontSize = size + 'px'; }
    it.taille = size; it.souligner = (k) => { el.style.setProperty('--u', clamp(k).toFixed(4)); return it; };
    this._std.titre = it; return it;
  }
  /** Sous-titre : tableau de segments (séparés par des points) ou chaîne. o: { bas=92 (px), taille=40 } */
  sousTitre(seg, o = {}) {
    const html = Array.isArray(seg) ? seg.map(s => `<span>${s}</span>`).join('<span class="sep"></span>') : seg;
    const it = this._add('ov-sous', html); it.el.style.bottom = (o.bas ?? 92) + 'px'; if (o.taille) it.el.style.fontSize = o.taille + 'px';
    this._std.sous = it; return it;
  }
  /** Mise en place standard d'une scène : vignette + bande + badge + titre (+ sous-titre). Retour { titre, sous, badge, bande }.
   *  Puis dans update : ov.intro(t). */
  standard(titreHtml, sous, o = {}) {
    this.vignette(); this.bande({ h: sous ? 470 : 400 }); this.badge();
    const titre = this.titre(titreHtml, { sous: !!sous, ...o }); const s = sous ? this.sousTitre(sous) : null;
    return { titre, sous: s, badge: this._std.badge, bande: this._std.bande };
  }
  /** Animation d'entrée standard : tout est lisible avant ~1,3 s et RESTE affiché (les clips sont coupés n'importe où). t0 : décalage. */
  intro(t, t0 = 0) {
    const s = this._std; t -= t0;
    if (s.vignette) s.vignette.voir(1); if (s.bande) s.bande.voir(sstep(0, .5, t));
    if (s.badge) s.badge.entre(t, .1, .5, -20);
    if (s.titre) { s.titre.entre(t, .15, .65, 44); s.titre.souligner(easeOut(prog(t, .65, 1.25))); }
    if (s.sous) s.sous.entre(t, .7, .6, 26);
  }

  /** Rangée de pastilles. items : chaînes ou { html, style:'accent'|'clair' }. css : position du conteneur.
   *  Retour : item conteneur + .items[] (chacun pilotable) + .cascade(t, t0, pas=.18) (apparition une à une). */
  pastilles(items, css = {}) {
    const box = this._add('ov-pastilles').css(css); box.items = items.map(p => { const e = document.createElement('div'); const o = typeof p === 'string' ? { html: p } : p;
      e.className = 'ov-pastille ' + (o.style || ''); e.innerHTML = o.html; box.el.appendChild(e); const it = new Item(e); it.el.style.position = 'relative'; return it; });
    box.cascade = (t, t0 = 0, pas = .18) => { box.voir(1); box.items.forEach((it, i) => it.pop(t, t0 + i * pas)); return box; };
    return box;
  }
  /** Carte recto/verso qui se retourne. o: { x, y, w=380, h=220, recto: html, verso: html }
   *  item.retourner(k) : 0 = recto, 1 = verso. */
  carte(o = {}) {
    const it = this._add('ov-carte', `<div class="in"><div class="face recto">${o.recto || ''}</div><div class="face verso">${o.verso || ''}</div></div>`);
    it.css({ left: (o.x ?? 0) + 'px', top: (o.y ?? 0) + 'px', width: (o.w ?? 380) + 'px', height: (o.h ?? 220) + 'px' });
    const inn = it.el.firstChild; it.retourner = (k) => { inn.style.transform = `rotateY(${(clamp(k) * 180).toFixed(2)}deg)`; return it; }; it.retourner(0); return it;
  }
  /** Liste à puces animée. lignes : html[]. Retour : item + .items[] + .cascade(t, t0, pas). */
  liste(lignes, css = {}) {
    const box = this._add('ov-liste').css(css); box.items = lignes.map(h => { const e = document.createElement('div'); e.className = 'li'; e.innerHTML = `<span>${h}</span>`; box.el.appendChild(e); const it = new Item(e); e.style.position = 'relative'; return it; });
    box.cascade = (t, t0 = 0, pas = .35) => { box.voir(1); box.items.forEach((it, i) => { const u = easeOut(prog(t, t0 + i * pas, t0 + i * pas + .45)); it.voir(u, { dx: (1 - u) * -40 }); }); return box; };
    return box;
  }
  /** Logo (clé de LOGOS). o: { x, y, h=160 (px), plaque: forcer true/false, couleurPlaque }.
   *  Les logos STI2D sont posés d'office sur une plaque claire. */
  logo(nom, o = {}) {
    const L = LOGOS[nom]; if (!L) throw new Error('logo inconnu : ' + nom);
    const plaque = o.plaque ?? L.plaque; const it = this._add('ov-logo' + (plaque ? ' plaque' : ''), `<img src="${L.src}" alt="">`);
    it.css({ left: (o.x ?? 0) + 'px', top: (o.y ?? 0) + 'px', height: (o.h ?? 160) + 'px' }); if (o.couleurPlaque) it.el.style.setProperty('--plaque', o.couleurPlaque);
    it.largeur = (o.h ?? 160) * L.ratio; return it;
  }
  /** QR code sur carte blanche. src : chaîne SVG ('<svg…'), URL d'image, ou null (motif provisoire « QR à venir »).
   *  o: { x, y, taille=300, legende='Scanne-moi !' } */
  qr(src, o = {}) {
    const T = o.taille ?? 300; let code;
    if (src && src.trim().startsWith('<svg')) code = src; else if (src) code = `<img src="${src}" alt="">`; else code = qrProvisoire();
    const it = this._add('ov-qr', `<div class="code" style="width:${T}px;height:${T}px">${code}</div>${o.legende === '' ? '' : `<div>${o.legende ?? (src ? 'Scanne-moi !' : 'QR code à venir')}</div>`}`);
    return it.css({ left: (o.x ?? 0) + 'px', top: (o.y ?? 0) + 'px' });
  }
  /** Étiquette ancrée sur un point 3D. item.suivre(posMonde, camera, k, {dx, dy}) la place à l'écran (centrée au-dessus du point).
   *  style : ''|'accent'|'sombre'. Reste dans le cadre (bornée aux marges). */
  etiquette(html, style = '') {
    const it = this._add('ov-etiquette ' + style, html); const v = new THREE.Vector3(); let w = 0, h = 0;
    it.suivre = (pos, camera, k = 1, o = {}) => { if (k <= .001) return it.voir(0);
      if (!w) { w = it.el.offsetWidth; h = it.el.offsetHeight; }
      camera.updateMatrixWorld(); v.copy(pos).project(camera); if (v.z > 1) return it.voir(0);
      const x = clamp((v.x * .5 + .5) * W + (o.dx || 0) - w / 2, 40, W - 40 - w), y = clamp((-v.y * .5 + .5) * H + (o.dy ?? -30) - h, 40, H - 40 - h);
      it.x = x; it.y = y; return it.voir(k, { ech: o.ech }); };
    it.el.style.transformOrigin = '50% 100%'; return it;
  }
  /** Projette un point monde en pixels écran [x, y] (pour placer un élément libre). */
  projeter(pos, camera) { camera.updateMatrixWorld(); const v = pos.clone().project(camera); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H]; }
  /** Carton plein écran (scène provisoire). */
  carton(id, titre, note = 'Scène en préparation') { const it = this._add('ov-carton', `<div class="id">${id}</div><h1>${titre}</h1><div class="barre"></div><p>${note}</p>`); it.barre = it.el.querySelector('.barre'); return it; }
}

/** Motif provisoire (déterministe) en attendant le vrai QR code. */
function qrProvisoire() {
  let s = 12345; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const n = 21; let d = ''; const coin = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!coin(x, y) && r() > .52) d += `M${x} ${y}h1v1h-1z`;
  const m = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#0b1a2c"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#0b1a2c"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#0b1a2c" opacity=".35"/>${m(0, 0)}${m(n - 7, 0)}${m(0, n - 7)}</svg>`;
}
