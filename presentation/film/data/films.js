// data/films.js — programme des deux films, recopié de SCENARIO.md (v2, 02/12/2026).
// SOURCE UNIQUE des durées : le lecteur (index.html), la page de scène (scene.html) et tools/render_film.py la lisent.
// d = [90 s, 3 min, 5 min] ; null = scène absente de ce format. La scène est RENDUE à sa durée 5 min (d[2]) ;
// les formats courts gardent le DÉBUT du clip. id = nom du fichier scenes/<id>.js.
export const FORMATS = [90, 180, 300];
/** Durée (s) du fondu enchaîné entre deux scènes — même valeur dans le lecteur et dans ffmpeg (xfade). */
export const XFADE = 0.6;
/** Durée (s) du fondu depuis/vers la couleur de fond au tout début et à la toute fin du film (bouclage propre). */
export const FONDU_BORD = 0.5;

export const FILMS = {
  si: {
    palette: 'si', nom: 'Spécialité SI', fond: '#043572',
    scenes: [
      { id: 'S1', moment: 'Accroche', titre: 'Et si c\'était toi qui inventais demain ?', d: [10, 15, 20] },
      { id: 'S2', moment: 'Comprendre', titre: 'Comprendre comment ça marche… pour le rendre meilleur', d: [10, 20, 30] },
      { id: 'S3', moment: 'La démarche', titre: 'Imaginer · Modéliser · Simuler · Prototyper', d: [10, 20, 30] },
      { id: 'S4', moment: 'Équipe', titre: 'Ensemble, on va plus loin', d: [15, 25, 35] },
      { id: 'S5', moment: 'Défis réels', titre: 'Soleil, cyclones, énergie : nos défis', d: [null, 15, 25] },
      { id: 'S6', moment: 'En classe', titre: 'Nos projets : des robots !', d: [null, 20, 30] },
      { id: 'S7', moment: 'Après le bac', titre: 'Où ça mène ?', d: [15, 20, 35] },
      { id: 'S8', moment: 'Débouchés', titre: 'Des métiers qui changent le monde', d: [15, 25, 35] },
      { id: 'Splus', etiquette: 'S+', moment: 'Un projet de A à Z', titre: 'Le robot livreur, de l\'idée au prototype', d: [null, null, 30] },
      { id: 'S9', moment: 'Final', titre: 'Spécialité SI — Deviens ingénieur·e', d: [15, 20, 30] },
      { id: 'CR', moment: 'Crédits', titre: 'Crédits', d: [8, 8, 10] },
    ],
  },
  sti2d: {
    palette: 'sti2d', nom: 'Filière STI2D', fond: '#0a2f1f',
    scenes: [
      { id: 'T1', moment: 'Accroche', titre: 'Tu aimes voir tes idées prendre forme ?', d: [10, 15, 20] },
      { id: 'T2', moment: 'La filière', titre: 'Apprendre par le concret', d: [10, 15, 25] },
      { id: 'T3', moment: '4 spécialités', titre: '4 spécialités, 4 univers', d: [15, 30, 45] },
      { id: 'T4', moment: 'Projets', titre: 'Nos projets : ça bouge !', d: [15, 30, 45] },
      { id: 'T5', moment: 'Les outils', titre: 'Les outils des pros', d: [null, 15, 20] },
      { id: 'T6', moment: 'Après le bac', titre: 'Bac STI2D → ingénieur·e : c\'est possible', d: [15, 25, 40] },
      { id: 'T7', moment: 'Débouchés', titre: 'Des métiers d\'avenir', d: [15, 30, 45] },
      { id: 'Tplus', etiquette: 'T+', moment: 'Une journée en STI2D', titre: 'Une journée en STI2D', d: [null, null, 30] },
      { id: 'T9', moment: 'Final', titre: 'STI2D — Le concret pour réussir', d: [10, 20, 30] },
      { id: 'CR', moment: 'Crédits', titre: 'Crédits', d: [8, 8, 10] },
    ],
  },
};

/** Programme d'un film pour un format : scènes présentes, avec durée et instant de début (s).
 *  Chronologie : la scène i commence à debut_i et dure d_i ; elle reste à l'image XFADE secondes de plus, sous le fondu
 *  d'entrée de la scène i+1 (c'est exactement ce que fait ffmpeg xfade). Total = somme des d_i = format. */
export function programme(film, format) {
  const f = FILMS[film]; const k = FORMATS.indexOf(Number(format)); if (!f || k < 0) throw new Error(`film/format inconnu : ${film}/${format}`);
  let t = 0; const out = [];
  for (const s of f.scenes) { const d = s.d[k]; if (d == null) continue; out.push({ ...s, duree: d, duree5: s.d[2], debut: t }); t += d; }
  return { film, format: Number(format), scenes: out, total: t };
}
/** Fiche d'une scène (par id ou étiquette 'S+'). */
export function ficheScene(film, id) {
  const s = FILMS[film]?.scenes.find(s => s.id === id || s.etiquette === id); return s ? { ...s, duree5: s.d[2] } : null;
}
