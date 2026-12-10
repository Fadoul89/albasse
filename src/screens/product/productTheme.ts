// Palette premium bleu nuit + or, LOCALE a la page produit.
// Ne modifie pas le theme global (src/theme) ni les autres ecrans.

export const productColors = {
  navyTop: '#103084',
  navyMid: '#0b225f',
  navyBottom: '#071538',

  card: 'rgba(12, 34, 92, 0.55)',
  cardBorder: 'rgba(224, 188, 92, 0.55)',

  goldDeep: '#c2922f',
  gold: '#e0bc5c',
  goldLight: '#f3d98f',

  cream: '#f6f1e6',
  creamMuted: 'rgba(246, 241, 230, 0.75)',
  creamFaint: 'rgba(246, 241, 230, 0.45)',

  green: '#25D366',
  greenDark: '#169247',
  red: '#e23b3b',

  divider: 'rgba(224, 188, 92, 0.3)',
};

export const productGradients = {
  background: ['#103084', '#0b225f', '#071538'] as readonly [string, string, string],
  gold: ['#f3d98f', '#d4a53c'] as readonly [string, string],
  // barre de prix en vert (demande du patron)
  priceBox: ['#2ec16e', '#149a4c'] as readonly [string, string],
};
