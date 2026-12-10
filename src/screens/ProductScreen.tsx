import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { fonts } from '../theme';
import { useProductBySlug, useProducts } from '../hooks/useProducts';
import { useReviews } from '../hooks/useReviews';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { trackProductView, trackAddToCart } from '../lib/analytics';
import { ScreenHeader } from '../components/ScreenHeader';
import { StarRating } from '../components/StarRating';
import { ProductCard } from '../components/ProductCard';
import { ProductHeader } from './product/ProductHeader';
import { ProductGallery } from './product/ProductGallery';
import { ProductInfoPanel } from './product/ProductInfoPanel';
import { ProductReassurance } from './product/ProductReassurance';
import { ProductDescriptionAccordion } from './product/ProductDescriptionAccordion';
import { ProductMobileStickyBar } from './product/ProductMobileStickyBar';
import { productColors, productGradients } from './product/productTheme';
import { SITE_URL } from './product/productFormat';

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
        <ScrollView contentContainerStyle={styles.notFoundBody}>
          <Text style={styles.notFoundTitle}>Produit indisponible</Text>
          <Text style={styles.notFound}>
            Ce produit n'existe plus ou a été retiré de la boutique.
          </Text>
          {suggestions.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Vous aimerez peut-être</Text>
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

  const handleCommander = () => {
    addItem(product, quantity, color, size);
    trackAddToCart(product.id);
    navigation.navigate('Checkout');
  };

  const infoPanelProps = {
    product,
    color,
    size,
    quantity,
    onColorChange: setColor,
    onSizeChange: setSize,
    onQuantityChange: setQuantity,
    onCommander: handleCommander,
    onAddToCart: handleAddToCart,
    whatsappNumber: storeSettings.whatsapp,
    productUrl,
  };

  return (
    <LinearGradient colors={productGradients.background} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.screen}>
      <ProductHeader />
      <ScrollView contentContainerStyle={isDesktop ? styles.desktopScroll : styles.mobileScroll}>
        <View style={isDesktop && styles.desktopMaxWidth}>
          {isDesktop ? (
            <View style={styles.desktopRow}>
              <ProductGallery images={product.images} productName={product.name} layout="desktop" />
              <ProductInfoPanel {...infoPanelProps} layout="desktop" />
            </View>
          ) : (
            <View style={styles.body}>
              <ProductGallery images={product.images} productName={product.name} layout="mobile" />
              <ProductInfoPanel {...infoPanelProps} layout="mobile" />
            </View>
          )}

          <View style={isDesktop ? styles.desktopBelowSections : styles.body}>
            <View style={styles.reassuranceWrap}>
              <ProductReassurance />
            </View>

            <View style={styles.descWrap}>
              <ProductDescriptionAccordion description={product.description} defaultExpanded />
            </View>

            <View style={styles.reviewsSection}>
              <Text style={styles.sectionTitle}>Avis clients ({reviews.length})</Text>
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

      {!isDesktop && (
        <ProductMobileStickyBar
          onCommander={handleCommander}
          whatsappNumber={storeSettings.whatsapp}
          productName={product.name}
          productUrl={productUrl}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: productColors.navyBottom },
  notFoundBody: { paddingHorizontal: 16, paddingTop: 16 },
  notFoundTitle: { fontFamily: fonts.display, fontSize: 22, color: productColors.cream, marginBottom: 8 },
  notFound: { color: productColors.creamFaint, fontFamily: fonts.body, fontSize: 14 },
  suggestionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 16 },
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 18 },
  mobileScroll: { paddingBottom: 110 },
  desktopScroll: { paddingBottom: 60, alignItems: 'center' },
  desktopMaxWidth: { width: '100%', maxWidth: DESKTOP_MAX_CONTENT_WIDTH },
  desktopRow: { flexDirection: 'row', gap: 32, paddingHorizontal: 24, paddingTop: 24 },
  desktopBelowSections: { paddingHorizontal: 24, paddingTop: 24, gap: 20 },
  reassuranceWrap: {},
  descWrap: {},
  sectionTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: productColors.cream,
    marginBottom: 10,
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  reviewsSection: { marginTop: 4 },
  noReviews: { fontFamily: fonts.body, color: productColors.creamFaint, fontSize: 13 },
  reviewCard: {
    backgroundColor: productColors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: productColors.divider,
    padding: 14,
    marginBottom: 10,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewAuthor: { color: productColors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  reviewComment: { color: productColors.creamMuted, fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
});
