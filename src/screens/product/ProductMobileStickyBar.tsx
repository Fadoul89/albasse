import React from 'react';
import { View, StyleSheet } from 'react-native';
import { productColors } from './productTheme';
import { ProductActionButtons } from './ProductActionButtons';

interface Props {
  onCommander: () => void;
  whatsappNumber: string | null;
  productName: string;
  productUrl: string;
}

export function ProductMobileStickyBar({ onCommander, whatsappNumber, productName, productUrl }: Props) {
  return (
    <View style={styles.footer}>
      <ProductActionButtons
        onCommander={onCommander}
        whatsappNumber={whatsappNumber}
        productName={productName}
        productUrl={productUrl}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    padding: 12,
    backgroundColor: productColors.navyBottom,
    borderTopWidth: 1,
    borderTopColor: productColors.cardBorder,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
