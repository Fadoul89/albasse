// Listes de tailles standards (données par le patron, 29 novembre 2026), pour cocher au lieu de taper
// librement dans la fiche article — évite les erreurs de saisie (une taille tapée dans le champ couleur, etc.).
// Un article hors de ces catégories (parfum, électronique...) garde le champ texte libre comme avant.
export const CLOTHING_LETTER_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
export const CLOTHING_NUMERIC_SIZES = ['46', '48', '50', '52', '54', '56', '58', '60', '62'];
export const WOMEN_DRESS_SIZES = ['54', '56', '58', '60'];
export const SHOE_SIZES = ['40', '41', '42', '43', '44', '45', '46'];

export interface SizeGroup {
  label: string;
  values: string[];
}

// La catégorie principale de l'article (rootName) et sa catégorie exacte (categoryName, utile pour distinguer
// « Robe »/« Ebaya » des autres sous-catégories de « Vêtements pour femmes », ex. « Pour les filles »).
export function sizeGroupsFor(rootName: string | null | undefined, categoryName: string | null | undefined): SizeGroup[] | null {
  if (rootName === 'Chaussures') return [{ label: 'Pointure', values: SHOE_SIZES }];
  if (categoryName === 'Robe' || categoryName === 'Ebaya') return [{ label: 'Taille', values: WOMEN_DRESS_SIZES }];
  if (rootName === 'Vêtements') {
    return [
      { label: 'Taille (lettre)', values: CLOTHING_LETTER_SIZES },
      { label: 'Taille (numéro)', values: CLOTHING_NUMERIC_SIZES },
    ];
  }
  return null;
}
