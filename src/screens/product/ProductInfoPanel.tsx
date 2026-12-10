import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Product } from '../../types';
import { fonts } from '../../theme';
import { StarRating } from '../../components/StarRating';
import { FavoriteButton } from '../../components/FavoriteButton';
import { ProductActionButtons } from './ProductActionButtons';
import { productColors, productGradients } from './productTheme';
import { formatXAF } from './productFormat';

interface Props {
  product: Product;
  color: string | null;
  size: string | null;
  quantity: number;
  onColorChange: (c: string) => void;
  onSizeChange: (s: string) => void;
  onQuantityChange: (q: number) => void;
  onCommander: () => void;
  onAddToCart: () => void;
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
  onCommander,
  onAddToCart,
  whatsappNumber,
  productUrl,
  layout = 'mobile',
}: Props) {
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round((1 - product.price / product.compare_at_price) * 100)
      : null;

  const shareOn = (network: 'whatsapp' | 'facebook' | 'linkedin') => {
    const url = encodeURIComponent(productUrl);
    const text = encodeURIComponent(product.name);
    const links = {
      whatsapp: `https://wa.me/?text=${text}%20${url}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    };
    Linking.openURL(links[network]);
  };

  return (
    <View style={layout === 'desktop' ? styles.desktopWrap : undefined}>
      <View style={styles.nameRow}>
        <Text style={styles.name}>{product.name}</Text>
        <FavoriteButton productId={product.id} style={styles.favBtn} />
      </View>
      <StarRating rating={product.rating} showValue reviewCount={product.review_count} />

      <View style={styles.badgeRow}>
        <LinearGradient
          colors={productGradients.gold}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.verifiedBadge}
        >
          <Text style={styles.verifiedCheck}>✅</Text>
          <Text style={styles.verifiedText}>VENDEUR VÉRIFIÉ</Text>
        </LinearGradient>
      </View>

      <LinearGradient
        colors={productGradients.priceBox}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.priceBox}
      >
        <Text style={styles.priceText}>{formatXAF(product.price)}</Text>
      </LinearGradient>
      {(product.compare_at_price || discount) && (
        <View style={styles.compareRow}>
          {product.compare_at_price && (
            <Text style={styles.comparePrice}>{formatXAF(product.compare_at_price)}</Text>
          )}
          {discount && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discount}%</Text>
            </View>
          )}
        </View>
      )}

      {product.colors.length > 0 && (
        <View style={styles.selectorSection}>
          <Text style={styles.selectorLabel}>Couleur :</Text>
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
          <Text style={styles.selectorLabel}>Taille :</Text>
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
        <Text style={styles.selectorLabel}>Quantité :</Text>
        <View style={styles.qtyRow}>
          <Pressable onPress={() => onQuantityChange(Math.max(1, quantity - 1))}>
            <LinearGradient colors={productGradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.qtyBtn}>
              <Text style={styles.qtyBtnText}>−</Text>
            </LinearGradient>
          </Pressable>
          <View style={styles.qtyValueBox}>
            <Text style={styles.qtyValue}>{quantity}</Text>
          </View>
          <Pressable onPress={() => onQuantityChange(Math.min(product.stock, quantity + 1))}>
            <LinearGradient colors={productGradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.qtyBtn}>
              <Text style={styles.qtyBtnText}>+</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      <View style={styles.actionsWrap}>
        <ProductActionButtons
          onCommander={onCommander}
          whatsappNumber={whatsappNumber}
          productName={product.name}
          productUrl={productUrl}
        />
        <Pressable style={styles.addToCartBtn} onPress={onAddToCart}>
          <Text style={styles.addToCartText}>＋ Ajouter au panier</Text>
        </Pressable>
      </View>

      <View style={styles.shareSection}>
        <Text style={styles.shareLabel}>Partager ce produit :</Text>
        <View style={styles.shareRow}>
          <Pressable style={[styles.shareBtn, styles.shareWa]} onPress={() => shareOn('whatsapp')}>
            <Text style={styles.shareBtnText}>WhatsApp</Text>
          </Pressable>
          <Pressable style={[styles.shareBtn, styles.shareFb]} onPress={() => shareOn('facebook')}>
            <Text style={styles.shareBtnText}>Facebook</Text>
          </Pressable>
          <Pressable style={[styles.shareBtn, styles.shareLi]} onPress={() => shareOn('linkedin')}>
            <Text style={styles.shareBtnText}>LinkedIn</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desktopWrap: { flex: 0.95 },
  nameRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  name: { flex: 1, fontFamily: fonts.displayBold, fontSize: 26, color: productColors.cream },
  favBtn: { backgroundColor: productColors.card, marginTop: 2 },
  badgeRow: { flexDirection: 'row', marginTop: 10 },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  verifiedCheck: { fontSize: 12 },
  verifiedText: { fontFamily: fonts.bodyBold, fontSize: 11, color: '#1a1205', letterSpacing: 0.5 },
  priceBox: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  priceText: { fontFamily: fonts.bodyBold, fontSize: 28, color: '#1a1205', letterSpacing: 0.5 },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  comparePrice: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: productColors.creamFaint,
    textDecorationLine: 'line-through',
  },
  discountBadge: { backgroundColor: productColors.red, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  discountText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 12 },
  selectorSection: { marginTop: 18 },
  selectorLabel: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: productColors.cream, marginBottom: 8 },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    borderWidth: 1,
    borderColor: productColors.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: productColors.card,
  },
  optionChipActive: { borderColor: productColors.gold, backgroundColor: 'rgba(224, 188, 92, 0.18)' },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: productColors.creamMuted },
  optionTextActive: { color: productColors.goldLight },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: { width: 48, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { color: '#1a1205', fontSize: 24, fontFamily: fonts.bodyBold },
  qtyValueBox: {
    minWidth: 56,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: productColors.cardBorder,
    backgroundColor: productColors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: { color: productColors.cream, fontFamily: fonts.bodyBold, fontSize: 18 },
  actionsWrap: { marginTop: 20, gap: 12 },
  addToCartBtn: {
    borderWidth: 1.5,
    borderColor: productColors.gold,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
  },
  addToCartText: { fontFamily: fonts.bodyBold, fontSize: 15, color: productColors.goldLight },
  shareSection: { marginTop: 20 },
  shareLabel: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: productColors.creamMuted, marginBottom: 8 },
  shareRow: { flexDirection: 'row', gap: 8 },
  shareBtn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  shareWa: { backgroundColor: productColors.green },
  shareFb: { backgroundColor: '#1877f2' },
  shareLi: { backgroundColor: '#0a66c2' },
  shareBtnText: { fontFamily: fonts.bodyBold, fontSize: 13, color: '#fff' },
});
