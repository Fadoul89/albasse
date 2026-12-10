import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts, radius, spacing } from '../../theme';

const ITEMS = [
  { icon: '🚚', text: 'Livraison rapide\ndans tout le Tchad' },
  { icon: '💵', text: 'Paiement\nà la livraison' },
  { icon: '🔄', text: 'Retour\nsous 72 h' },
  { icon: '🎧', text: 'Service client\nréactif' },
];

export function ProductReassurance() {
  return (
    <View style={styles.wrap}>
      {ITEMS.map((item) => (
        <View key={item.icon} style={styles.item}>
          <Text style={styles.icon}>{item.icon}</Text>
          <Text style={styles.text}>{item.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.panel,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  item: { width: '50%', alignItems: 'center', paddingVertical: spacing.sm, gap: 4 },
  icon: { fontSize: 20 },
  text: { fontFamily: fonts.bodyMedium, fontSize: 11.5, color: colors.creamMuted, textAlign: 'center' },
});
