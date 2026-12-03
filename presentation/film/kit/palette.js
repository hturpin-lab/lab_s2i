// kit/palette.js — chartes graphiques des deux films.
// Tout le kit lit ses couleurs dans PAL (palette ACTIVE). Le moteur appelle usePalette('si'|'sti2d')
// AVANT de construire les scènes : le même décor sort bleu (SI) ou vert (STI2D).
// Règle : dans une scène, ne jamais écrire une couleur de charte « en dur » ; passer par PAL.xxx.
// Les couleurs « universelles » (peaux, cheveux, bois, pneus, rouge/vert de signalisation) sont dans COMMUN.

export const PALETTES = {
  // ---- SI : charte « Blueprint » ----
  si: {
    nom: 'si', filiere: 'Spécialité SI',
    nuit: 0x083679, nuit2: 0x043572,          // fonds
    primaire: 0x1B4F8C,                         // bleu
    vif: 0x2078eb,                              // bleu vif
    accent: 0xFFC21A,                           // jaune (mot clé, soulignement, détails)
    accentClair: 0xffe08a,
    neutre: 0x56677A,                           // acier
    clair: 0xEEF3F9,                            // brume (texte, objets clairs)
    trait: 0x9fb2c9,                            // traits, cotes
    // dérivées « décor »
    fond: 0x06306a, sol: 0x0a3b80, mur: 0x0c3d80, plinthe: 0x0a2f66,
    grilleForte: 'rgba(76,150,240,.42)', grilleFine: 'rgba(159,178,201,.13)',
    ciel: ['#2a6fd0', '#7fb0ea', '#bcd4f0'], relief: ['#3f75b8', '#2d5e9e', '#1f4a84'],
    mer: 0x1c62c4, terre: 0x2d5e9e, vegetation: 0x2f8f6a,
    hemiCiel: 0xdfeaff, hemiSol: 0x0a2e66, contre: 0x8fb8ff,
    // objets du décor
    meuble: 0xb9c7d8, meubleFonce: 0x6f86a3, plateau: 0xdfe7f1, metal: 0x8ea2ba,
    robot: 0x2f7fe0, ecran: 0x0a1d3d, ecranTrait: 0x5fb0ff,
    // vêtements conseillés (variés mais dans la charte)
    habits: [0x1B4F8C, 0xc4d3e4, 0x3d7fd6, 0x56677A, 0xEEF3F9, 0x2b3a4f, 0xFFC21A],
    pantalons: [0x2b3a4f, 0x34558c, 0x283548, 0x1f2c3f, 0x56677A],
    // CSS (calque de texte)
    css: { fond: '#043572', fondRGB: '4,53,114', bandeRGB: '4,40,92', texte: '#EEF3F9', texte2: '#dce6f2',
      accent: '#FFC21A', vif: '#2078eb', primaire: '#1B4F8C', trait: '#9fb2c9', nuit: '#083679', carte: '#EEF3F9', encre: '#0b2a5c' },
  },
  // ---- STI2D : charte « développement durable » ----
  sti2d: {
    nom: 'sti2d', filiere: 'Filière STI2D',
    nuit: 0x0a2f1f, nuit2: 0x08281a,
    primaire: 0x1a4d2a,                         // vert foncé
    vif: 0x4caf50,                              // vert clair
    accent: 0xf39c12,                           // orange
    accentClair: 0xffc76b,
    neutre: 0x5d7566,
    clair: 0xe8f5e9,                            // voile
    trait: 0x81c784,                            // vert pastel
    fond: 0x0c3823, sol: 0x124a2c, mur: 0x14502f, plinthe: 0x0c3a22,
    grilleForte: 'rgba(129,199,132,.40)', grilleFine: 'rgba(232,245,233,.12)',
    ciel: ['#2e9bd6', '#8fd0e8', '#d6f0e4'], relief: ['#3f9a58', '#2e7d32', '#1a5a2c'],
    mer: 0x1f8fb8, terre: 0x2e7d32, vegetation: 0x43a047,
    hemiCiel: 0xeaffef, hemiSol: 0x0c3a22, contre: 0xa5e8b0,
    meuble: 0xc3d6c6, meubleFonce: 0x6f9478, plateau: 0xe3efe4, metal: 0x93ab98,
    robot: 0x2e7d32, ecran: 0x0a2416, ecranTrait: 0x81e089,
    habits: [0x2e7d32, 0xe8f5e9, 0x4caf50, 0x5d7566, 0xf39c12, 0x1a4d2a, 0x81c784],
    pantalons: [0x23382b, 0x2f4a55, 0x1d2f27, 0x3b4a41, 0x34558c],
    css: { fond: '#0a2f1f', fondRGB: '10,47,31', bandeRGB: '8,38,24', texte: '#f1faf2', texte2: '#d9eedb',
      accent: '#f39c12', vif: '#4caf50', primaire: '#1a4d2a', trait: '#81c784', nuit: '#0a2f1f', carte: '#e8f5e9', encre: '#0f3a22' },
  },
};

// Couleurs indépendantes de la charte.
export const COMMUN = {
  // carnations (palette réunionnaise variée, du plus clair au plus foncé)
  peaux: { clair: 0xf1c7a0, beige: 0xe2b088, dore: 0xd39a68, caramel: 0xb97a50, brun: 0x9c6443, fonce: 0x74482f, ebene: 0x5f3b26 },
  cheveux: { noir: 0x15100d, brunFonce: 0x22160f, brun: 0x3a2516, chatain: 0x6a4428, auburn: 0x7a3b1e, blond: 0xb98a4a },
  pneu: 0x1d2733, sombre: 0x2b2f36, carton: 0xc9a77c, laiton: 0xd6b25a, pcb: 0x0f5b56,
  rouge: 0xd33a2c, vert: 0x25b46a, vertLed: 0x3dff8a, blanc: 0xffffff, postit: 0xffd45a,
};

// Palette active (objet muté par usePalette ; les modules gardent la même référence).
export const PAL = { ...PALETTES.si };

/** Active une charte ('si' ou 'sti2d'). À appeler avant toute construction de scène. */
export function usePalette(nom) {
  const p = PALETTES[nom] || PALETTES.si;
  for (const k of Object.keys(PAL)) delete PAL[k];
  Object.assign(PAL, p);
  return PAL;
}

/** '#rrggbb' à partir d'un entier 0xRRGGBB (pour les dessins canvas 2D). */
export const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
/** 'rgba(r,g,b,a)' à partir d'un entier. */
export const rgba = (n, a = 1) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
