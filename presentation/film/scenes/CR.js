// GÉNÉRIQUE DE FIN « Crédits » — commun aux films SI et STI2D (consigne d'Henri, 02/12/2026).
// 10 s (5 min) · 8 s (3 min) · 8 s (90 s). Tout est lisible dès ~3 s (coupes = début du clip).
// Même générique pour les versions muettes et avec voix off (consigne d'Henri : pas de ligne « voix off »).
//   0 – 3 s  logo de la filière, puis les lignes de crédits en cascade ; QR code à droite
//   3 – 10   tenue ; robot qui tourne lentement en fond, fondu vers le fond pour reboucler
import { THREE, TAU, clamp, sstep, prog, easeOut, makeStage, camShots, camDrift } from '../kit/core.js';
import { PAL } from '../kit/palette.js';
import { plateau } from '../kit/env.js';
import { robot } from '../kit/props.js';

export function creerGenerique(avecVoix) {
  return {
    id: avecVoix ? 'CRV' : 'CR',

    async build(ctx) {
      Object.assign(ctx, makeStage({ fov: 30, fog: [9, 22], ombre: { aire: 2.5, cible: [0, .3, 0] } }));
      const { scene } = ctx; const S = ctx.S; const si = ctx.film === 'si';
      plateau(scene, { socle: .7 });
      S.robot = robot({ type: si ? 'suiveur' : 'course', parent: scene, y: .12 });
      S.plans = { a: { pos: [.3, 1.3, 4.6], look: [-1.75, -.55, 0] }, b: { pos: [.45, 1.4, 4.9], look: [-1.7, -.55, 0] } };

      const ov = ctx.ov;
      // voile sombre à gauche pour la lisibilité
      S.voile = ov.el('', { left: 0, top: 0, width: '1300px', height: '1080px', background: `linear-gradient(90deg, ${si ? 'rgba(4,30,70,.92)' : 'rgba(6,30,20,.92)'} 0%, rgba(0,0,0,.72) 70%, rgba(0,0,0,0) 100%)` });
      S.logo = si ? ov.logo('si', { x: 110, y: 64, h: 170 }) : ov.logo('sti2d', { x: 110, y: 70, h: 150 });
      const L = (lab, nom, detail) => `<div style="font:700 34px Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:${PAL.accentCss || 'var(--accent)'}">${lab}</div>`
        + `<div style="font:800 46px Inter,system-ui,sans-serif;color:#fff;margin-top:2px">${nom}</div>`
        + (detail ? `<div style="font:500 40px Inter,system-ui,sans-serif;color:rgba(255,255,255,.86);margin-top:2px">${detail}</div>` : '');
      const lignes = [
        L('Conception, scénario et pédagogie', 'Henri Turpin', 'professeur certifié de sciences industrielles de l\'ingénieur'),
        L('Établissement', 'Lycée Jean-Claude Fruteau · Saint-Benoît', 'Académie de La Réunion · Éducation nationale'),
        L('Réalisation : animation 3D et montage', 'Claude, intelligence artificielle (Anthropic)'),
      ];
      const y0 = si ? 270 : 262, pas = 190;
      S.items = lignes.map((h, i) => ov.el(`<div style="text-align:left">${h}</div>`, { left: '112px', top: (y0 + i * pas) + 'px', width: '1180px' }));
      S.copy = ov.el('© 2026 Henri Turpin · Partage pédagogique autorisé', { left: '112px', top: '988px', font: '600 34px Inter,system-ui,sans-serif', color: 'rgba(255,255,255,.8)' });
      let svg = null;
      try { svg = await (await fetch(new URL(`../assets/qr/qr_${ctx.film}.svg`, import.meta.url))).text(); svg = svg.slice(svg.indexOf('<svg')); } catch (e) { svg = null; }
      S.qr = ov.qr(svg || new URL(`../assets/qr/qr_${ctx.film}.png`, import.meta.url).href, { x: 1430, y: 560, taille: 300, legende: 'Revoir la présentation' });
      S.qr.el.lastChild.style.fontSize = '36px'; S.qr.el.lastChild.style.textAlign = 'center';
    },

    update(t, ctx) {
      const S = ctx.S, camera = ctx.camera;
      const d = .35 * t; S.robot.root.position.set(.38 * Math.cos(d), .12, .38 * Math.sin(d)); S.robot.root.rotation.y = -d;
      S.robot.rouler(d * 3); S.robot.osciller(t); S.robot.led(1, PAL.accent);
      camShots(camera, t, [[0, S.plans.a], [10.6, S.plans.b]]); camDrift(camera, t, .015);
      S.voile.voir(1);
      const k = easeOut(prog(t, .1, .7)); S.logo.voir(k, { dy: (1 - k) * -20 });
      S.items.forEach((it, i) => { const u = easeOut(prog(t, .5 + i * .45, 1.05 + i * .45)); it.voir(u, { dx: (1 - u) * -40 }); });
      const c = easeOut(prog(t, 2.2, 2.8)); S.copy.voir(c); S.qr.voir(easeOut(prog(t, 1.2, 1.8)));
    },
  };
}

export default creerGenerique(false);
