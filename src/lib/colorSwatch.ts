// Petite pastille de couleur devant le nom (ex: "● Cognac") quand le texte tapé par l'admin
// correspond à une vraie couleur reconnue. Beaucoup de champs "couleur" contiennent en fait
// autre chose (une pointure, "01"/"02", un groupe sanguin...) : dans ce cas, pas de pastille,
// juste le texte comme avant.
const KNOWN: [string, string][] = [
  ['noir', '#1a1a1a'],
  ['blanc', '#f5f5f0'],
  ['blanche', '#f5f5f0'],
  ['blanch', '#f5f5f0'],
  ['ivoire', '#e8dfc8'],
  ['creme', '#e3d6b0'],
  ['beige', '#d8c9a3'],
  ['camel', '#b08458'],
  ['cognac', '#9a5b2e'],
  ['chocolat', '#5a3418'],
  ['chocolate', '#5a3418'],
  ['coffee', '#5a3418'],
  ['marron', '#6b4423'],
  ['brun', '#6b4423'],
  ['tan', '#b08458'],
  ['bleu', '#2e5fa3'],
  ['bleue', '#2e5fa3'],
  ['blue', '#2e5fa3'],
  ['turquoise', '#30d5c8'],
  ['kaki', '#8a7f5e'],
  ['khaki', '#8a7f5e'],
  ['kakhi', '#8a7f5e'],
  ['vert', '#4a7c3a'],
  ['green', '#4a7c3a'],
  ['olive', '#6f7230'],
  ['gris', '#9b9b9b'],
  ['grise', '#9b9b9b'],
  ['girs', '#9b9b9b'],
  ['argent', '#c0c0c0'],
  ['argentee', '#c0c0c0'],
  ['silver', '#c0c0c0'],
  ['dore', '#c79a3e'],
  ['gold', '#c79a3e'],
  ['rouge', '#b03a2e'],
  ['rouse', '#b03a2e'],
  ['bourdaux', '#6e1423'],
  ['bordeaux', '#6e1423'],
  ['rose', '#e8a0b4'],
  ['pink', '#e8a0b4'],
  ['jaune', '#e8c547'],
  ['yellow', '#e8c547'],
  ['orange', '#d9772e'],
  ['violet', '#7b5ea7'],
  ['purple', '#7b5ea7'],
  ['marine', '#1b2a4a'],
  ['ciel', '#87ceeb'],
];

// Mots-clés très courts (2-3 lettres) : seulement en correspondance EXACTE, jamais en préfixe
// (sinon "or" matcherait à tort "orange", par exemple).
const EXACT_ONLY: [string, string][] = [['or', '#c79a3e']];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

export function colorSwatchHex(name: string): string | null {
  const tokens = normalize(name).split(/[^a-z]+/).filter(Boolean);
  for (const token of tokens) {
    const exact = [...KNOWN, ...EXACT_ONLY].find(([key]) => token === key);
    if (exact) return exact[1];
    const prefix = KNOWN.find(([key]) => token.startsWith(key));
    if (prefix) return prefix[1];
  }
  return null;
}
