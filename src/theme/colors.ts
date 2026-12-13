export const colors = {
  // Thème clair « boutique » (demande du patron, 13 décembre 2026) : fond crème doux, cartes blanches, accent doré.
  // Les noms restent ceux de l'ancien thème bleu : cream = couleur du TEXTE (brun très foncé), background/panel = fonds clairs.
  background: '#fbf6ea',
  panel: '#ffffff',
  panelAlt: '#f6edd8',

  gold: '#c79a3e',
  // doré plus profond : lisible comme TEXTE sur fond clair (contraste 4,5:1 sur blanc)
  goldLight: '#9a6f12',
  goldGradient: ['#c79a3e', '#e7c87a'] as const,

  red: '#d8232a',

  // texte principal (brun presque noir) ; ink = texte posé sur un fond doré ou foncé
  cream: '#1b1405',
  ink: '#1b1405',
  creamMuted: 'rgba(27, 20, 5, 0.75)',
  creamFaint: 'rgba(27, 20, 5, 0.66)',
  // seulement pour un décor sans texte (étoile vide) : jamais pour du texte
  decorFaint: 'rgba(27, 20, 5, 0.28)',

  border: 'rgba(199, 154, 62, 0.35)',
  overlay: 'rgba(27, 20, 5, 0.55)',

  success: '#2e8b57',
  error: '#d8232a',

  errorText: '#c0262d',
  successText: '#1f7a45',
};
