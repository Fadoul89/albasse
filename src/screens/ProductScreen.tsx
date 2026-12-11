import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  Pressable,
  Platform,
  Share,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';

import type { RouteProp } from '@react-navigation/native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';
import { useProductBySlug, useProducts } from '../hooks/useProducts';
import { shownOldPrice, realDiscountPct, flashActive } from '../lib/promotions';
import { isNewProduct } from '../lib/isNewProduct';
import { colorSwatchHex } from '../lib/colorSwatch';
import { offerTexts, studentDeal } from '../lib/studentOffer';
import { useReviews } from '../hooks/useReviews';
import { useCategories } from '../hooks/useCategories';
import { rootOf } from '../lib/subCategories';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import { trackProductView, trackAddToCart, trackWhatsAppClick } from '../lib/analytics';
import { endProductView, enrichProductMeta, startProductView, trackVariant } from '../lib/browsingTracker';
import { facebookSharerUrl, shareOnFacebook } from '../lib/facebookShare';
import { linkedinShareUrl, shareOnLinkedIn } from '../lib/linkedinShare';
import { ScreenHeader } from '../components/ScreenHeader';
import { StarRating } from '../components/StarRating';
import { GoldButton } from '../components/GoldButton';
import { VibrateView } from '../components/VibrateView';
import { ProductCard } from '../components/ProductCard';
import { FavoriteButton } from '../components/FavoriteButton';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { guestOrderAllowed } from '../lib/accountWall';
import { WebPushBanner } from '../components/WebPushBanner';
import { ORDER_WHATSAPP } from '../constants/shopRules'; // numéro WhatsApp qui reçoit les commandes (chiffres uniquement)
import { useWebPageMeta } from '../lib/webPageMeta';

// badges de confiance (fond transparent, réduits pour le téléphone)
const BADGE_VERIFIED = require('../../assets/badge-vendeur-verifie.png');
const BADGE_YEARS = require('../../assets/badge-13-ans.png');

const { width } = Dimensions.get('window');
const formatXAF = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;
const SITE_URL = 'https://www.albasseshopping.com';

interface Props {
  route: RouteProp<RootStackParamList, 'Product'>;
}

export function ProductScreen({ route }: Props) {
  const { slug } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { product, redirectSlug, isLoading } = useProductBySlug(slug);
  const { products: allProducts } = useProducts();
  const { reviews } = useReviews(product?.id ?? '');
  const setOrderItem = useCartStore((s) => s.setOrderItem);
  const showToast = useToastStore((s) => s.show);
  const profile = useAuthStore((s) => s.profile);
  const { settings: storeSettings, isLoading: storeSettingsLoading } = useStoreSettings();
  // l'admin peut cacher le bouton « Commander sur WhatsApp » (page Produits)
  const showWhatsAppOrder = !storeSettingsLoading && storeSettings.whatsapp_order_enabled !== false;

  const [activeImage, setActiveImage] = useState(0);
  const [color, setColor] = useState<string | null>(product?.colors[0] ?? null);
  const [size, setSize] = useState<string | null>(product?.sizes[0] ?? null);
  const [quantity, setQuantity] = useState(1);
  const [colorChosen, setColorChosen] = useState(false);
  const [sizeChosen, setSizeChosen] = useState(false);

  useEffect(() => {
    if (product) trackProductView(product.id);
  }, [product?.id]);

  // Suivi pour Zara (seulement si le visiteur ne l'a pas refusé) : le temps ACTIF commence quand la fiche est à l'écran
  // et s'arrête quand on la quitte (autre page, retour, autre produit).
  const { categories } = useCategories();
  // sous-catégories : le suivi de navigation (Zara) compte la catégorie PRINCIPALE de l'article
  const category = rootOf(categories, product?.category_id);
  const meta = useMemo(
    () => (product ? { id: product.id, name: product.name, slug: product.slug, categoryId: product.category_id, categorySlug: category?.slug ?? null, categoryName: category?.name ?? null } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product?.id, product?.name, product?.slug, category?.slug, category?.name]
  );
  const watchId = meta?.id;
  useFocusEffect(
    useCallback(() => {
      if (!meta) return undefined;
      startProductView(meta);
      return () => endProductView('leave');
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [watchId])
  );
  useEffect(() => {
    if (meta?.categorySlug) enrichProductMeta(meta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta?.categorySlug]);

  useWebPageMeta(
    product ? `${product.name} — Albasse Shopping` : 'Albasse Shopping',
    product
      ? `${product.name}${category?.name ? ` (${category.name})` : ''} à ${formatXAF(product.price)} sur Albasse Shopping. Livraison dans tout le Tchad, paiement à la livraison à N'Djamena.`
      : "Boutique en ligne au Tchad : mode, chaussures, montres, parfums et plus. Prix en FCFA, livraison dans tout le Tchad."
  );

  useEffect(() => {
    if (redirectSlug) {
      navigation.setParams({ slug: redirectSlug });
    }
  }, [redirectSlug]);

  // article retiré ou jamais existé (lien périmé, partagé sur WhatsApp…) : on renvoie directement à l'accueil,
  // sans page « produit indisponible » à afficher (demande du patron, 28 novembre 2026).
  const notFound = !isLoading && (!product || !product.is_active);
  useEffect(() => {
    if (notFound) navigation.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'Home' } }] });
  }, [notFound]);

  if (!product || !product.is_active) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Produit" showBack />
      </View>
    );
  }

  const relatedProducts = allProducts
    .filter((p) => p.is_active && p.id !== product.id)
    .sort((a, b) => {
      const aSame = a.category_id === product.category_id ? 0 : 1;
      const bSame = b.category_id === product.category_id ? 0 : 1;
      return aSame - bSame;
    })
    .slice(0, 8);

  // Plus de panier : « Commander » ouvre directement la page de commande avec cet article (une commande = un article).
  const handleOrder = () => {
    // une seule taille / couleur : choisie d'office ; plusieurs : le client choisit avant de commander (comme avec Zara)
    const pickedSize = size ?? (product.sizes.length === 1 ? product.sizes[0] : null);
    const pickedColor = color ?? (product.colors.length === 1 ? product.colors[0] : null);
    if (product.sizes.length > 1 && !pickedSize) {
      showToast('Choisissez votre taille avant de commander.', { title: 'Taille', type: 'info' });
      return;
    }
    if (product.colors.length > 1 && !pickedColor) {
      showToast('Choisissez votre couleur avant de commander.', { title: 'Couleur', type: 'info' });
      return;
    }
    setOrderItem(product, quantity, pickedColor, pickedSize);
    trackAddToCart(product.id, 'site');
    // sans compte, le visiteur commande quand même (ses informations sont demandées sur la page de commande, son compte est créé à la confirmation)
    // sauf si « Compte obligatoire » est activé : il doit alors créer son compte ou se connecter d'abord
    if (!profile && !guestOrderAllowed(storeSettings.account_required)) {
      showToast('Créez un compte ou connectez-vous pour passer une commande.', {
        title: 'Compte requis',
        type: 'info',
      });
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('Checkout');
  };

  const getShareUrl = () => {
    const isApprovedAffiliate = profile?.is_affiliate && profile.affiliate_status === 'approved' && profile.referral_code;
    return isApprovedAffiliate
      ? `${SITE_URL}/produit/${product.slug}?ref=${profile!.referral_code}`
      : `${SITE_URL}/produit/${product.slug}`;
  };

  const shareToWhatsApp = () => {
    const text = `${product.name} — ${formatXAF(product.price)}\n${getShareUrl()}`;
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`);
  };

  const orderOnWhatsApp = () => {
    trackAddToCart(product.id, 'whatsapp');
    void trackWhatsAppClick('produit', product.id);
    const lines = [
      'Bonjour Albasse Shopping, je veux commander :',
      `🛍️ ${product.name.trim()}`,
      `💰 Prix : ${formatXAF(product.price)}`,
    ];
    if (product.colors.length > 0) {
      lines.push(`🎨 Couleur : ${colorChosen && color ? color : 'à préciser'}`);
    }
    if (product.sizes.length > 0) {
      lines.push(`📏 Taille : ${sizeChosen && size ? size : 'à préciser'}`);
    }
    lines.push(`🔢 Quantité : ${quantity}`);
    lines.push(`🔗 ${SITE_URL}/produit/${product.slug}`);
    Linking.openURL(`https://wa.me/${ORDER_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`);
  };

  // sur téléphone : l'application Facebook (pas le navigateur) ; la page de partage du site Facebook seulement sans l'application
  const shareToFacebook = () => {
    if (Platform.OS === 'web') shareOnFacebook(getShareUrl());
    else Linking.openURL(facebookSharerUrl(getShareUrl()));
  };

  // la page de partage de LinkedIn dans un nouvel onglet (la fiche reste affichée)
  const shareToLinkedIn = () => {
    if (Platform.OS === 'web') shareOnLinkedIn(getShareUrl());
    else Linking.openURL(linkedinShareUrl(getShareUrl()));
  };

  const handleShare = async () => {
    const url = getShareUrl();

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

  return (
    <View style={styles.screen}>
      <WebPushBanner />
      <ScreenHeader
        title={product.name}
        showBack
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FavoriteButton productId={product.id} likes={product.likes_count} />
            <Pressable onPress={handleShare} hitSlop={10}>
              <Text style={styles.shareIcon}>↗</Text>
            </Pressable>
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.mainImageContainer}>
          <Image
            source={{ uri: product.images[activeImage] }}
            accessibilityLabel={product.images.length > 1 ? `${product.name} - photo ${activeImage + 1}` : product.name}
            style={styles.mainImage}
            contentFit="cover"
            transition={150}
          />
          {isNewProduct(product.created_at) && (
            <View style={styles.newProductBadge} testID="product-new-badge-detail">
              <Text style={styles.newProductBadgeText}>✨ NOUVEAUTÉ</Text>
            </View>
          )}
        </View>
        {product.images.length > 1 && (
          <ScrollView horizontal contentContainerStyle={styles.thumbRow} showsHorizontalScrollIndicator={false}>
            {product.images.map((uri, i) => (
              <Pressable
                key={uri}
                testID={`product-thumb-${i}`}
                onPress={() => {
                  setActiveImage(i);
                  if (meta) trackVariant(meta, 'image', String(i));
                }}
              >
                <Image
                  source={{ uri }}
                  accessibilityLabel={`${product.name} - miniature ${i + 1}`}
                  style={[styles.thumb, i === activeImage && styles.thumbActive]}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={styles.body}>
          <View style={styles.headRow}>
            <View style={styles.headMain}>
              <Text style={styles.name}>{product.name}</Text>
              <StarRating rating={product.rating} showValue reviewCount={product.review_count} />

              {/* offre élèves/étudiants (lib/studentOffer) : le prix de l'offre seulement pour un client qui a écrit « élève » ou « étudiant » dans son compte */}
              {(() => {
                const deal = studentDeal(product, profile);
                const oldPrice = !deal ? shownOldPrice(product) : null;
                const discountPct = oldPrice ? realDiscountPct(product.price, oldPrice) : null;
                return (
                  <>
                    <View style={styles.priceRow}>
                      <Text style={styles.price} testID="product-price">{formatXAF(deal ? deal.price : product.price)}</Text>
                      {deal ? (
                        <Text style={styles.comparePrice} testID="product-student-list-price">{formatXAF(deal.listPrice)}</Text>
                      ) : (
                        oldPrice && <Text style={styles.comparePrice} testID="product-old-price">{formatXAF(oldPrice)}</Text>
                      )}
                      {discountPct !== null && (
                        <View style={styles.discountBadge} testID="product-discount-badge">
                          <Text style={styles.discountBadgeText}>
                            {flashActive(product) ? '⚡ ' : '🔥 '}
                            -{discountPct}%
                          </Text>
                        </View>
                      )}
                    </View>
                    {deal ? (
                      <Text style={styles.studentOffer} testID="student-offer-line">{offerTexts.line(deal, 'fr')}</Text>
                    ) : null}
                  </>
                );
              })()}
            </View>

            {/* badges de confiance de la boutique, petits, à droite du nom et du prix */}
            <View style={styles.trustCol} testID="product-trust-badges">
              <Image source={BADGE_VERIFIED} style={styles.badgeVerified} contentFit="contain" accessibilityLabel="Vendeur vérifié" />
              <Image source={BADGE_YEARS} style={styles.badgeYears} contentFit="contain" accessibilityLabel="13 ans d’expérience" />
            </View>
          </View>

          {/* choix couleur / taille / quantité juste sous le prix */}
          {product.colors.length > 0 && (
            <View style={styles.selectorSection}>
              <Text style={styles.selectorLabel}>Couleur</Text>
              <View style={styles.optionsRow}>
                {product.colors.map((c) => {
                  const swatch = colorSwatchHex(c);
                  return (
                    <Pressable
                      key={c}
                      style={[styles.optionChip, styles.colorChip, color === c && styles.optionChipActive]}
                      onPress={() => {
                        setColor(c);
                        setColorChosen(true);
                        if (meta) trackVariant(meta, 'color', c);
                      }}
                    >
                      {swatch && <View style={[styles.colorDot, { backgroundColor: swatch }]} />}
                      <Text style={[styles.optionText, color === c && styles.optionTextActive]}>{c}</Text>
                    </Pressable>
                  );
                })}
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
                    onPress={() => {
                      setSize(s);
                      setSizeChosen(true);
                      if (meta) trackVariant(meta, 'size', s);
                    }}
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
              <Pressable
                style={styles.qtyBtn}
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </Pressable>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <Pressable
                style={styles.qtyBtn}
                onPress={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </Pressable>
            </View>
          </View>

          {showWhatsAppOrder && (
            <>
              <VibrateView testID="product-wa-vibrate">
                <Pressable style={styles.waOrderBtn} onPress={orderOnWhatsApp} testID="product-wa-order">
                  <Text style={styles.waOrderText}>💬 Commander sur WhatsApp</Text>
                </Pressable>
              </VibrateView>
              <Text style={styles.waOrderHint}>
                {storeSettings.account_required ? '' : 'Sans créer de compte · '}💵 Paiement à la livraison possible
              </Text>
            </>
          )}

          <View style={styles.shareRow}>
            <Text style={styles.shareLabel}>Partager :</Text>
            <Pressable style={[styles.shareBtn, styles.shareBtnWhatsApp]} onPress={shareToWhatsApp}>
              <Text style={styles.shareBtnTextWhatsApp}>💬 WhatsApp</Text>
            </Pressable>
            <Pressable style={[styles.shareBtn, styles.shareBtnFacebook]} onPress={shareToFacebook}>
              <Text style={styles.shareBtnText}>📘 Facebook</Text>
            </Pressable>
            <Pressable style={[styles.shareBtn, styles.shareBtnLinkedIn]} onPress={shareToLinkedIn} testID="share-linkedin">
              <Text style={styles.shareBtnText}>💼 LinkedIn</Text>
            </Pressable>
          </View>

          <Text style={styles.description}>{product.description}</Text>

          <View style={styles.reviewsSection}>
            <Text style={styles.selectorLabel}>Avis clients ({reviews.length})</Text>
            {reviews.length === 0 && (
              <Text style={styles.noReviews}>Aucun avis pour le moment.</Text>
            )}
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

          {relatedProducts.length > 0 && (
            <View style={styles.selectorSection}>
              <Text style={styles.selectorLabel}>Vous aimerez peut-être</Text>
              <View style={styles.suggestionsGrid}>
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <VibrateView style={{ flex: 1 }} delayMs={300} testID="product-order-vibrate">
          <GoldButton label="Commander" variant="gold" onPress={handleOrder} magnetic />
        </VibrateView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  shareIcon: { color: colors.gold, fontSize: 20, fontFamily: fonts.bodyBold },
  suggestionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing.md },
  mainImageContainer: { position: 'relative', width, backgroundColor: colors.panel },
  mainImage: { width, aspectRatio: 0.4, backgroundColor: colors.panel },
  newProductBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#FDB913',
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    zIndex: 10,
  },
  newProductBadgeText: { color: '#000000', fontFamily: fonts.bodyBold, fontSize: 12 },
  thumbRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 8 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbActive: { borderColor: colors.gold, borderWidth: 2 },
  body: { paddingHorizontal: spacing.md, paddingTop: spacing.md },
  name: { fontFamily: fonts.display, fontSize: 22, color: colors.cream, marginBottom: 6 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headMain: { flex: 1, minWidth: 0 },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, marginTop: 10 },
  trustCol: { alignItems: 'center', gap: 4 },
  badgeVerified: { width: 46, height: 46 },
  badgeYears: { width: 102, height: 34 },
  price: { fontFamily: fonts.bodyBold, fontSize: 20, color: colors.successText },
  comparePrice: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.errorText,
    textDecorationLine: 'line-through',
  },
  studentOffer: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 19, color: colors.goldLight, marginTop: 6 },
  discountBadge: { backgroundColor: colors.red, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  discountBadgeText: { color: colors.cream, fontFamily: fonts.bodyBold, fontSize: 12 },
  colorChip: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  colorDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(244, 239, 228, 0.4)' },
  waOrderBtn: {
    backgroundColor: '#25D366',
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  waOrderText: { color: '#06240f', fontFamily: fonts.bodyBold, fontSize: 16 },
  waOrderHint: {
    color: colors.creamMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  shareRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  // « Partager : » sur sa propre ligne : les trois boutons (WhatsApp, Facebook, LinkedIn) tiennent côte à côte, même sur un petit téléphone
  shareLabel: { width: '100%', color: colors.creamMuted, fontFamily: fonts.bodyMedium, fontSize: 12 },
  shareBtn: { borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  shareBtnWhatsApp: { backgroundColor: '#25D366' },
  shareBtnFacebook: { backgroundColor: '#1877F2' },
  shareBtnLinkedIn: { backgroundColor: '#0A66C2' },
  shareBtnText: { color: '#ffffff', fontFamily: fonts.bodyBold, fontSize: 12 },
  shareBtnTextWhatsApp: { color: '#06240f', fontFamily: fonts.bodyBold, fontSize: 12 },
  description: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.creamMuted,
    lineHeight: 21,
    marginTop: spacing.md,
  },
  selectorSection: { marginTop: spacing.lg },
  selectorLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.cream,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    borderWidth: 2,
    borderColor: colors.gold,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: colors.panelAlt,
  },
  optionChipActive: { borderColor: colors.goldLight, backgroundColor: colors.gold },
  optionText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.cream },
  optionTextActive: { color: colors.background, fontFamily: fonts.bodyBold },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  qtyBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { color: colors.background, fontSize: 22, fontFamily: fonts.bodyBold },
  qtyValue: { color: colors.cream, fontFamily: fonts.bodyBold, fontSize: 20, minWidth: 24, textAlign: 'center' },
  reviewsSection: { marginTop: spacing.xl },
  noReviews: { fontFamily: fonts.body, color: colors.creamFaint, fontSize: 13 },
  reviewCard: {
    backgroundColor: colors.panel,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewAuthor: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  reviewComment: { color: colors.creamMuted, fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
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
