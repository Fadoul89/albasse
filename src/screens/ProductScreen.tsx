import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Share,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import type { RouteProp } from '@react-navigation/native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { fonts } from '../theme';
import { useProductBySlug, useProducts } from '../hooks/useProducts';
import { shownOldPrice, realDiscountPct, flashActive } from '../lib/promotions';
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
import { ProductHeader } from './product/ProductHeader';
import { ProductReassurance } from './product/ProductReassurance';
import { productColors, productGradients } from './product/productTheme';

// badges de confiance (fond transparent, réduits pour le téléphone)
const BADGE_VERIFIED = require('../../assets/badge-vendeur-verifie.png');
const BADGE_YEARS = require('../../assets/badge-13-ans.png');

const formatXAF = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;
const SITE_URL = 'https://www.albasseshopping.com';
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
  const setOrderItem = useCartStore((s) => s.setOrderItem);
  const showToast = useToastStore((s) => s.show);
  const profile = useAuthStore((s) => s.profile);
  const { settings: storeSettings, isLoading: storeSettingsLoading } = useStoreSettings();
  // l'admin peut cacher le bouton « Commander sur WhatsApp » (page Produits)
  const showWhatsAppOrder = !storeSettingsLoading && storeSettings.whatsapp_order_enabled !== false;
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;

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

  // ---- blocs d'affichage (réutilisés en disposition mobile une colonne / PC deux colonnes) ----

  const gallery = (
    <View style={isDesktop ? styles.galleryCol : undefined}>
      <View style={styles.galleryFrame}>
        <Image
          source={{ uri: product.images[activeImage] }}
          accessibilityLabel={product.images.length > 1 ? `${product.name} - photo ${activeImage + 1}` : product.name}
          style={styles.mainImage}
          contentFit="cover"
          transition={150}
        />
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
      </View>
    </View>
  );

  const deal = studentDeal(product, profile);
  const oldPrice = !deal ? shownOldPrice(product) : null;
  const discountPct = oldPrice ? realDiscountPct(product.price, oldPrice) : null;

  const info = (
    <View style={isDesktop ? styles.infoCol : undefined}>
      <View style={styles.headRow}>
        <Text style={styles.name}>{product.name}</Text>
        <View style={styles.headActions}>
          <FavoriteButton productId={product.id} likes={product.likes_count} />
          <Pressable onPress={handleShare} hitSlop={10}>
            <Text style={styles.shareIcon}>↗</Text>
          </Pressable>
        </View>
      </View>
      <StarRating rating={product.rating} showValue reviewCount={product.review_count} />

      {/* badges de confiance de la boutique (images réelles) */}
      <View style={styles.trustRow} testID="product-trust-badges">
        <Image source={BADGE_VERIFIED} style={styles.badgeVerified} contentFit="contain" accessibilityLabel="Vendeur vérifié" />
        <Image source={BADGE_YEARS} style={styles.badgeYears} contentFit="contain" accessibilityLabel="13 ans d’expérience" />
      </View>

      {/* bloc de prix doré */}
      <LinearGradient
        colors={productGradients.priceBox}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.priceBox}
      >
        <Text style={styles.priceText} testID="product-price">{formatXAF(deal ? deal.price : product.price)}</Text>
      </LinearGradient>
      {(deal || oldPrice || discountPct !== null) && (
        <View style={styles.compareRow}>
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
      )}
      {deal ? (
        <Text style={styles.studentOffer} testID="student-offer-line">{offerTexts.line(deal, 'fr')}</Text>
      ) : null}

      {/* choix couleur / taille / quantité */}
      {product.colors.length > 0 && (
        <View style={styles.selectorSection}>
          <Text style={styles.selectorLabel}>Couleur :</Text>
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
          <Text style={styles.selectorLabel}>Taille :</Text>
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
        <Text style={styles.selectorLabel}>Quantité :</Text>
        <View style={styles.qtyRow}>
          <Pressable onPress={() => setQuantity((q) => Math.max(1, q - 1))}>
            <LinearGradient colors={productGradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.qtyBtn}>
              <Text style={styles.qtyBtnText}>−</Text>
            </LinearGradient>
          </Pressable>
          <View style={styles.qtyValueBox}>
            <Text style={styles.qtyValue}>{quantity}</Text>
          </View>
          <Pressable onPress={() => setQuantity((q) => Math.min(product.stock, q + 1))}>
            <LinearGradient colors={productGradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.qtyBtn}>
              <Text style={styles.qtyBtnText}>+</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      {/* Commander (doré) + WhatsApp (vert) côte à côte */}
      <View style={styles.actionRow}>
        <GoldButton label="🛒  Commander" variant="gold" onPress={handleOrder} magnetic style={styles.commanderBtn} />
        {showWhatsAppOrder && (
          <VibrateView style={styles.waFlex} testID="product-wa-vibrate">
            <Pressable style={styles.waOrderBtn} onPress={orderOnWhatsApp} testID="product-wa-order">
              <View style={styles.waLogo}>
                <Text style={styles.waLogoText}>✆</Text>
              </View>
              <Text style={styles.waOrderText}>WhatsApp</Text>
            </Pressable>
          </VibrateView>
        )}
      </View>
      {showWhatsAppOrder && (
        <Text style={styles.waOrderHint}>
          {storeSettings.account_required ? '' : 'Sans créer de compte · '}💵 Paiement à la livraison possible
        </Text>
      )}

      <View style={styles.shareRow}>
        <Text style={styles.shareLabel}>Partager ce produit :</Text>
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
    </View>
  );

  const belowSections = (
    <>
      <View style={styles.reassuranceWrap}>
        <ProductReassurance />
      </View>

      <View style={styles.descCard}>
        <Text style={styles.descTitle}>📄 Description</Text>
        <Text style={styles.description}>{product.description}</Text>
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
    </>
  );

  return (
    <LinearGradient colors={productGradients.background} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.screen}>
      <WebPushBanner />
      <ProductHeader />
      <ScrollView contentContainerStyle={isDesktop ? styles.desktopScroll : styles.mobileScroll}>
        <View style={isDesktop ? styles.desktopMaxWidth : undefined}>
          {isDesktop ? (
            <>
              <View style={styles.desktopRow}>
                {gallery}
                {info}
              </View>
              <View style={styles.desktopBelow}>{belowSections}</View>
            </>
          ) : (
            <View style={styles.body}>
              {gallery}
              {info}
              {belowSections}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <VibrateView style={{ flex: 1 }} delayMs={300} testID="product-order-vibrate">
          <GoldButton label="🛒  Commander" variant="gold" onPress={handleOrder} magnetic />
        </VibrateView>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: productColors.navyBottom },
  shareIcon: { color: productColors.goldLight, fontSize: 20, fontFamily: fonts.bodyBold },
  mobileScroll: { paddingBottom: 110 },
  desktopScroll: { paddingBottom: 110, alignItems: 'center' },
  desktopMaxWidth: { width: '100%', maxWidth: DESKTOP_MAX_CONTENT_WIDTH },
  desktopRow: { flexDirection: 'row', gap: 32, paddingHorizontal: 24, paddingTop: 24 },
  desktopBelow: { paddingHorizontal: 24, paddingTop: 24, gap: 20 },
  galleryCol: { flex: 1.05 },
  infoCol: { flex: 0.95 },
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 18 },

  galleryFrame: {
    backgroundColor: productColors.card,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: productColors.cardBorder,
    padding: 8,
  },
  mainImage: { width: '100%', aspectRatio: 0.9, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 12 },
  thumbRow: { paddingTop: 8, gap: 8 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: productColors.divider,
  },
  thumbActive: { borderColor: productColors.gold, borderWidth: 2 },

  headRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  name: { flex: 1, fontFamily: fonts.displayBold, fontSize: 24, color: productColors.cream },
  headActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  badgeVerified: { width: 46, height: 46 },
  badgeYears: { width: 102, height: 34 },

  priceBox: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  priceText: {
    fontFamily: fonts.bodyBold,
    fontSize: 28,
    color: '#ffffff',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' },
  comparePrice: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: productColors.creamFaint,
    textDecorationLine: 'line-through',
  },
  studentOffer: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 19, color: productColors.goldLight, marginTop: 6 },
  discountBadge: { backgroundColor: productColors.red, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  discountBadgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 12 },

  selectorSection: { marginTop: 18 },
  selectorLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: productColors.cream,
    marginBottom: 8,
  },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    borderWidth: 1.5,
    borderColor: productColors.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: productColors.card,
  },
  optionChipActive: { borderColor: productColors.gold, backgroundColor: 'rgba(224, 188, 92, 0.18)' },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: productColors.creamMuted },
  optionTextActive: { color: productColors.goldLight },
  colorChip: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  colorDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(246, 241, 230, 0.4)' },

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

  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 },
  commanderBtn: { flex: 1 },
  waFlex: { flex: 1 },
  waOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: productColors.green,
    borderRadius: 999,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: productColors.greenDark,
  },
  waLogo: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  waLogoText: { fontSize: 14, color: productColors.green, fontWeight: '900' },
  waOrderText: { color: '#ffffff', fontFamily: fonts.bodyBold, fontSize: 16 },
  waOrderHint: {
    color: productColors.creamMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },

  shareRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 18 },
  shareLabel: { width: '100%', color: productColors.creamMuted, fontFamily: fonts.bodyMedium, fontSize: 12 },
  shareBtn: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  shareBtnWhatsApp: { backgroundColor: '#25D366' },
  shareBtnFacebook: { backgroundColor: '#1877F2' },
  shareBtnLinkedIn: { backgroundColor: '#0A66C2' },
  shareBtnText: { color: '#ffffff', fontFamily: fonts.bodyBold, fontSize: 12 },
  shareBtnTextWhatsApp: { color: '#06240f', fontFamily: fonts.bodyBold, fontSize: 12 },

  reassuranceWrap: { marginTop: 20 },
  descCard: {
    marginTop: 20,
    backgroundColor: productColors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: productColors.cardBorder,
    padding: 16,
  },
  descTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: productColors.cream, marginBottom: 10 },
  description: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: productColors.creamMuted,
    lineHeight: 21,
  },
  reviewsSection: { marginTop: 20 },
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
  suggestionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 16 },

  footer: {
    flexDirection: 'row',
    gap: 10,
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
