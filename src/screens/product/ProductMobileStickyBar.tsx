import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, spacing } from '../../theme';
import { GoldButton } from '../../components/GoldButton';

interface Props {
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export function ProductMobileStickyBar({ onAddToCart, onBuyNow }: Props) {
  return (
    <View style={styles.footer}>
      <GoldButton label="Ajouter au panier" variant="outline" onPress={onAddToCart} style={{ flex: 1 }} />
      <GoldButton label="Acheter" variant="gold" onPress={onBuyNow} style={{ flex: 1 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: spacing.md,
    backgroundColor: colors.panelAlt,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
