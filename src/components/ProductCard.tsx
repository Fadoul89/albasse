import React from 'react';
import { Pressable, View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useLinkProps } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import type { Product } from '../types';
import { realDiscountPct, shownOldPrice } from '../lib/promotions';
import { useThumb } from '../lib/imageVariants';
import { colors, fonts, radius, spacing } from '../theme';
import { StarRating } from './StarRating';
import { FavoriteButton } from './FavoriteButton';
import { BlackFridayBadge } from './BlackFridayBadge';

// largeur par défaut (accueil, articles du même genre…) : selon la fenêtre ACTUELLE (avant : figée à l'ouverture du site)
function cardWidth(windowWidth: number, columns: number) {
  return Math.min((windowWidth - spacing.md * (columns + 1)) / columns, 220);
}

const formatXAF = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

// width : la largeur exacte donnée par une grille (useProductGrid) ; sinon, la largeur par défaut selon columns
export function ProductCard({ product, columns = 2, width }: { product: Product; columns?: number; width?: number }) {
  // lien réel <a href> sur le web (crawlable par Google) ; sur mobile, c'est juste onPress (pas d'URL native)
  const linkProps = useLinkProps<RootStackParamList>({ screen: 'Product', params: { slug: product.slug } });
  const { width: windowWidth } = useWindowDimensions();
  const CARD_WIDTH = width ?? cardWidth(windowWidth, columns);
  // l'ancien prix et le « -X % » seulement pendant une vraie promotion (vente flash ou promotion de Zara en cours)
  const oldPrice = shownOldPrice(product);
  const discount = oldPrice ? realDiscountPct(product.price, oldPrice) : null;
  const thumb = useThumb(product.images[0] ?? '');

  return (
    <Pressable
      testID={`product-card-${product.slug}`}
      style={[styles.card, { width: CARD_WIDTH }]}
      {...linkProps}
    >
      <View style={styles.imageWrap}>
        <Image accessibilityLabel={product.name} source={{ uri: thumb.uri }} onError={thumb.onError} style={styles.image} contentFit="cover" transition={150} />
        {discount && (
          <View style={styles.badge} testID="product-discount-badge">
            <Text style={styles.badgeText}>-{discount}%</Text>
          </View>
        )}
        {discount && <BlackFridayBadge compact style={styles.blackFridayBadge} />}
        <FavoriteButton productId={product.id} likes={product.likes_count} style={styles.favoriteBtn} />
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {product.name}
      </Text>
      <View style={styles.priceRow}>
        {/* le prix en doré, et le bouton rond « + » qui ouvre la fiche de l'article */}
        <View style={styles.priceTag} testID="product-price">
          <Text style={styles.price}>
            {product.price.toLocaleString('fr-FR')}
            <Text style={styles.priceUnit}> FCFA</Text>
          </Text>
        </View>
        {/* l'ancien prix (vraie promotion seulement) : comme avant, en rouge barré */}
        {oldPrice && <Text style={styles.comparePrice} testID="product-old-price">{formatXAF(oldPrice)}</Text>}
        <View style={styles.plusBtn} pointerEvents="none">
          <Text style={styles.plusText}>+</Text>
        </View>
      </View>
      {/* les étoiles seulement quand l'article a des avis (des étoiles vides « (0) » donnent l'air que personne n'achète) */}
      {product.review_count > 0 ? <StarRating rating={product.rating} size={11} reviewCount={product.review_count} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
    backgroundColor: colors.panel,
    borderRadius: 20,
    padding: 8,
    shadowColor: '#7a5a14',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  imageWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.panelAlt,
    aspectRatio: 0.8,
    marginBottom: spacing.sm,
  },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.red,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  badgeText: { color: '#ffffff', fontFamily: fonts.bodyBold, fontSize: 11 },
  blackFridayBadge: { position: 'absolute', top: 30, left: 8 },
  favoriteBtn: { position: 'absolute', top: 8, right: 8 },
  name: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13, marginBottom: 5, paddingHorizontal: 2 },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, rowGap: 4, marginBottom: 4, paddingHorizontal: 2 },
  priceTag: { alignSelf: 'flex-start' },
  price: { color: colors.goldLight, fontFamily: fonts.bodyBold, fontSize: 15 },
  plusBtn: { marginLeft: 'auto', width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  plusText: { color: colors.ink, fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 20 },
  priceUnit: { fontSize: 10 },
  comparePrice: {
    color: colors.errorText,
    fontFamily: fonts.body,
    fontSize: 12,
    textDecorationLine: 'line-through',
  },
});
