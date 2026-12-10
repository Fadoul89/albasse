import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, Share, useWindowDimensions } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, fonts, spacing } from '../theme';
import { useProductBySlug, useProducts } from '../hooks/useProducts';
import { useReviews } from '../hooks/useReviews';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import { trackProductView, trackAddToCart } from '../lib/analytics';
import { ScreenHeader } from '../components/ScreenHeader';
import { StarRating } from '../components/StarRating';
import { ProductCard } from '../components/ProductCard';
import { FavoriteButton } from '../components/FavoriteButton';
import { ProductGallery } from './product/ProductGallery';
import { ProductInfoPanel } from './product/ProductInfoPanel';
import { ProductWhatsAppButton } from './product/ProductWhatsAppButton';
import { ProductReassurance } from './product/ProductReassurance';
import { ProductDescriptionAccordion } from './product/ProductDescriptionAccordion';
import { ProductMobileStickyBar } from './product/ProductMobileStickyBar';
import { formatXAF, SITE_URL } from './product/productFormat';

const DESKTOP_MIN_WIDTH = 1000;
const DESKTOP_MAX_CONTENT_WIDTH = 1100;

interface Props {
  route: RouteProp<RootStackParamList, 'Product'>;
}

export function ProductScreen({ route }: Props) {
  const { slug } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { product, redirectSlug, isLoading } = useProductBySlug(slug);
  const { products: allProducts } = useProducts();
  const { reviews } = useReviews(product?.id ?? '');
  const { settings: storeSettings } = useStoreSettings();
  const addItem = useCartStore((s) => s.addItem);
  const showToast = useToastStore((s) => s.show);
  const profile = useAuthStore((s) => s.profile);
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;

  const [color, setColor] = useState<string | null>(product?.colors[0] ?? null);
  const [size, setSize] = useState<string | null>(product?.sizes[0] ?? null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) trackProductView(product.id);
  }, [product?.id]);

  useEffect(() => {
    if (Platform.OS === 'web' && product) {
      document.title = `${product.name} — Albasse Shopping`;
    }
  }, [product?.name]);

  useEffect(() => {
    if (redirectSlug) {
      navigation.setParams({ slug: redirectSlug });
    }
  }, [redirectSlug]);

  if (!product || !product.is_active) {
    if (isLoading) {
      return (
        <View style={styles.screen}>
          <ScreenHeader title="Produit" showBack />
        </View>
      );
    }

    const suggestions = allProducts.filter((p) => p.is_active).slice(0, 4);
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Produit indisponible" showBack />
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.notFoundTitle}>Produit indisponible</Text>
          <Text style={styles.notFound}>
            Ce produit n'existe plus ou a été retiré de la boutique.
          </Text>
          {suggestions.length > 0 && (
            <>
              <Text style={[styles.selectorLabel, { marginTop: spacing.xl }]}>Vous aimerez peut-être</Text>
              <View style={styles.suggestionsGrid}>
                {suggestions.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  const productUrl = `${SITE_URL}/produit/${product.slug}`;

  const handleAddToCart = () => {
    addItem(product, quantity, color, size);
    trackAddToCart(product.id);
    showToast(`${product.name} (x${quantity})`, { title: 'Ajouté au panier ✓', type: 'success' });
  };

  const handleBuyNow = () => {
    addItem(product, quantity, color, size);
    trackAddToCart(product.id);
    navigation.navigate('Checkout');
  };

  const handleShare = async () => {
    const isApprovedAffiliate = profile?.is_affiliate && profile.affiliate_status === 'approved' && profile.referral_code;
    const url = isApprovedAffiliate ? `${productUrl}?ref=${profile!.referral_code}` : productUrl;

    if (Platform.OS === 'web') {
      const nav = typeof navigator !== 'undefined' ? navigator : null;
      if (nav?.share) {
        try {
          await nav.share({ title: product.name, text: product.name, url });
        } catch {
          // annulé par l'utilisateur ou non pris en charge
        }
      } else if (nav?.clipboard) {
        await nav.clipboard.writeText(url);
        showToast('Lien copié dans le presse-papiers.', { title: 'Prêt à partager 🔗', type: 'success' });
      }
      return;
    }

    try {
      await Share.share({ message: `${product.name} — ${formatXAF(product.price)}\n${url}`, url });
    } catch {
      // annulé par l'utilisateur
    }
  };

  const infoPanelProps = {
    product,
    color,
    size,
    quantity,
    onColorChange: setColor,
    onSizeChange: setSize,
    onQuantityChange: setQuantity,
    onAddToCart: handleAddToCart,
    onBuyNow: handleBuyNow,
    whatsappNumber: storeSettings.whatsapp,
    productUrl,
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={product.name}
        showBack
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FavoriteButton productId={product.id} />
            <Pressable onPress={handleShare} hitSlop={10}>
              <Text style={styles.shareIcon}>↗</Text>
            </Pressable>
          </View>
        }
      />
      <ScrollView contentContainerStyle={isDesktop ? styles.desktopScroll : { paddingBottom: 120 }}>
        <View style={isDesktop && styles.desktopMaxWidth}>
          {isDesktop ? (
            <View style={styles.desktopRow}>
              <ProductGallery images={product.images} productName={product.name} layout="desktop" />
              <ProductInfoPanel {...infoPanelProps} layout="desktop" />
            </View>
          ) : (
            <>
              <ProductGallery images={product.images} productName={product.name} layout="mobile" />
              <View style={styles.body}>
                <ProductInfoPanel {...infoPanelProps} layout="mobile" />
                <View style={styles.mobileWhatsApp}>
                  <ProductWhatsAppButton
                    phoneNumber={storeSettings.whatsapp}
                    productName={product.name}
                    productUrl={productUrl}
                  />
                </View>
              </View>
            </>
          )}

          <View style={isDesktop ? styles.desktopBelowSections : styles.body}>
            <Text style={styles.sectionTitle}>Description</Text>
            <ProductDescriptionAccordion description={product.description} defaultExpanded={isDesktop} />

            <View style={styles.reassuranceWrap}>
              <ProductReassurance />
            </View>

            <View style={styles.reviewsSection}>
              <Text style={styles.selectorLabel}>Avis clients ({reviews.length})</Text>
              {reviews.length === 0 && <Text style={styles.noReviews}>Aucun avis pour le moment.</Text>}
              {reviews.map((r) => (
                <View key={r.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewAuthor}>{r.author_name}</Text>
                    <StarRating rating={r.rating} size={11} />
                  </View>
                  <Text style={styles.reviewComment}>{r.comment}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {!isDesktop && <ProductMobileStickyBar onAddToCart={handleAddToCart} onBuyNow={handleBuyNow} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  shareIcon: { color: colors.gold, fontSize: 20, fontFamily: fonts.bodyBold },
  notFoundTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.cream, marginBottom: 8 },
  notFound: { color: colors.creamFaint, fontFamily: fonts.body, fontSize: 14 },
  suggestionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing.md },
  body: { paddingHorizontal: spacing.md, paddingTop: spacing.md },
  desktopScroll: { paddingBottom: 60, alignItems: 'center' },
  desktopMaxWidth: { width: '100%', maxWidth: DESKTOP_MAX_CONTENT_WIDTH },
  desktopRow: { flexDirection: 'row', gap: spacing.xl, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  desktopBelowSections: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  mobileWhatsApp: { marginTop: spacing.lg },
  sectionTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.cream,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectorLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.cream,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  reassuranceWrap: { marginTop: spacing.xl },
  reviewsSection: { marginTop: spacing.xl, marginBottom: spacing.xl },
  noReviews: { fontFamily: fonts.body, color: colors.creamFaint, fontSize: 13 },
  reviewCard: {
    backgroundColor: colors.panel,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewAuthor: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  reviewComment: { color: colors.creamMuted, fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
});
