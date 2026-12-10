import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { fonts } from '../../theme';
import { productColors } from './productTheme';

const COLUMNS = [
  { icon: '🚚', title: 'Livraison rapide', lines: ["N'Djamena : 10 min", 'Provinces : 24 h'] },
  { icon: '💳', title: 'Paiement', lines: ['À la livraison', 'ou Airtel / Moov Money'] },
  { icon: '🛡️', title: 'Produit original', lines: ['13 ans', "d'expérience"] },
];

export function ProductReassurance() {
  return (
    <View style={styles.wrap}>
      {COLUMNS.map((col, i) => (
        <React.Fragment key={col.title}>
          {i > 0 && <View style={styles.divider} />}
          <View style={styles.col}>
            <Text style={styles.icon}>{col.icon}</Text>
            <Text style={styles.title}>{col.title}</Text>
            {col.lines.map((line) => (
              <Text key={line} style={styles.line}>
                {line}
              </Text>
            ))}
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: productColors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: productColors.cardBorder,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  col: { flex: 1, alignItems: 'center', paddingHorizontal: 4, gap: 2 },
  divider: { width: 1, backgroundColor: productColors.divider, marginVertical: 4 },
  icon: { fontSize: 20, marginBottom: 2 },
  title: { fontFamily: fonts.bodyBold, fontSize: 12, color: productColors.goldLight, textAlign: 'center' },
  line: { fontFamily: fonts.bodyMedium, fontSize: 10.5, color: productColors.creamMuted, textAlign: 'center' },
});
