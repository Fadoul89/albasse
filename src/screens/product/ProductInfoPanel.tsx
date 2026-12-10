import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { Product } from '../../types';
import { colors, fonts, radius, spacing } from '../../theme';
import { StarRating } from '../../components/StarRating';
import { GoldButton } from '../../components/GoldButton';
import { ProductTrustBadges } from './ProductTrustBadges';
import { ProductWhatsAppButton } from './ProductWhatsAppButton';
import { formatXAF } from './productFormat';

interface Props {
  product: Product;
  color: string | null;
  size: string | null;
  quantity: number;
  onColorChange: (c: string) => void;
  onSizeChange: (s: string) => void;
  onQuantityChange: (q: number) => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
  whatsappNumber: string | null;
  productUrl: string;
  layout?: 'mobile' | 'desktop';
}

export function ProductInfoPanel({
  product,
  color,
  size,
  quantity,
  onColorChange,
  onSizeChange,
  onQuantityChange,
  onAddToCart,
  onBuyNow,
  whatsappNumber,
  productUrl,
  layout = 'mobile',
}: Props) {
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round((1 - product.price / product.compare_at_price) * 100)
      : null;

  return (
    <View style={layout === 'desktop' ? styles.desktopWrap : undefined}>
      <Text style={styles.name}>{product.name}</Text>
      <StarRating rating={product.rating} showValue reviewCount={product.review_count} />

      <View style={styles.trustWrap}>
        <ProductTrustBadges />
      </View>

      <View style={styles.priceRow}>
        <Text style={styles.price}>{formatXAF(product.price)}</Text>
        {product.compare_at_price && (
          <Text style={styles.comparePrice}>{formatXAF(product.compare_at_price)}</Text>
        )}
        {discount && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>-{discount}%</Text>
          </View>
        )}
      </View>

      {product.colors.length > 0 && (
        <View style={styles.selectorSection}>
          <Text style={styles.selectorLabel}>Couleur</Text>
          <View style={styles.optionsRow}>
            {product.colors.map((c) => (
              <Pressable
                key={c}
                style={[styles.optionChip, color === c && styles.optionChipActive]}
                onPress={() => onColorChange(c)}
              >
                <Text style={[styles.optionText, color === c && styles.optionTextActive]}>{c}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {product.sizes.length > 0 && (
        <View style={styles.selectorSection}>
          <Text style={styles.selectorLabel}>Taille</Text>
          <View style={styles.optionsRow}>
            {product.sizes.map((s) => (
              <Pressable
                key={s}
                style={[styles.optionChip, size === s && styles.optionChipActive]}
                onPress={() => onSizeChange(s)}
              >
                <Text style={[styles.optionText, size === s && styles.optionTextActive]}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={styles.selectorSection}>
        <Text style={styles.selectorLabel}>Quantité</Text>
        <View style={styles.qtyRow}>
          <Pressable style={styles.qtyBtn} onPress={() => onQuantityChange(Math.max(1, quantity - 1))}>
            <Text style={styles.qtyBtnText}>−</Text>
          </Pressable>
          <Text style={styles.qtyValue}>{quantity}</Text>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => onQuantityChange(Math.min(product.stock, quantity + 1))}
          >
            <Text style={styles.qtyBtnText}>+</Text>
          </Pressable>
        </View>
      </View>

      {layout === 'desktop' && (
        <View style={styles.desktopActions}>
          <GoldButton label="Acheter" variant="gold" onPress={onBuyNow} />
          <ProductWhatsAppButton
            phoneNumber={whatsappNumber}
            productName={product.name}
            productUrl={productUrl}
          />
          <GoldButton label="Ajouter au panier" variant="outline" onPress={onAddToCart} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopWrap: { flex: 0.95 },
  name: { fontFamily: fonts.display, fontSize: 22, color: colors.cream, marginBottom: 6 },
  trustWrap: { marginTop: spacing.sm },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: spacing.md, flexWrap: 'wrap' },
  price: { fontFamily: fonts.bodyBold, fontSize: 22, color: colors.goldLight },
  comparePrice: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.creamFaint,
    textDecorationLine: 'line-through',
  },
  discountBadge: { backgroundColor: colors.red, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  discountText: { color: colors.cream, fontFamily: fonts.bodyBold, fontSize: 12 },
  selectorSection: { marginTop: spacing.lg },
  selectorLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.cream,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.panel,
  },
  optionChipActive: { borderColor: colors.gold, backgroundColor: colors.panelAlt },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.creamMuted },
  optionTextActive: { color: colors.goldLight },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { color: colors.gold, fontSize: 18, fontFamily: fonts.bodyBold },
  qtyValue: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 16, minWidth: 20, textAlign: 'center' },
  desktopActions: { marginTop: spacing.xl, gap: 10 },
});
