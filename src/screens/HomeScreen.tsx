import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, Pressable, Animated, Easing, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';
import { useProducts } from '../hooks/useProducts';
import { useCategories } from '../hooks/useCategories';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { CategoryTile } from '../components/CategoryTile';
import { ProductCard } from '../components/ProductCard';
import { CountdownTimer } from '../components/CountdownTimer';
import { StoreFooter } from '../components/StoreFooter';
import { CustomerNotificationBell } from '../components/CustomerNotificationBell';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { SideAdBanner } from '../components/SideAdBanner';
import { ChadFlag } from '../components/ChadFlag';
import { CityClock } from '../components/CityClock';
import { ZaraAdCard } from '../components/ZaraAdCard';
import { BlackFridayBadge } from '../components/BlackFridayBadge';
import { MenuButton, SideMenu } from '../components/SideMenu';
import { TargetedAdCard } from '../components/TargetedAdCard';
import { WebPushBanner } from '../components/WebPushBanner';
import { SurveyCard } from '../components/SurveyCard';
import { AlbasseTV } from '../components/AlbasseTV';
import { TrustBadges } from '../components/TrustBadgesNative';
import { fetchOnlineCount, onlineLabel } from '../lib/onlineCount';
import { coldSeasonActive, coldSeasonPicks } from '../lib/coldSeason';
import { activeFlash, activePromotions, nextPromoChange } from '../lib/promotions';
import { articleCount, buildHomeSections, moreLabel } from '../lib/homeSections';
import { useWebPageMeta } from '../lib/webPageMeta';

const ONLINE_REFRESH_MS = 30000;

// Fond du titre ALBASSE SHOPPING (7 décembre 2026, demande du patron) : le désert de l'Ennedi, un chameau et le drapeau du Tchad.
// Version allégée (WebP 1200 px, ~140 Ko au lieu de 2,5 Mo). Cadrée en haut (8 %) : le chameau, l'homme et le drapeau restent visibles
// sur téléphone ET sur ordinateur (bandeau large et bas). Un voile bleu du site garde le titre lisible et se fond dans la suite de la page.
const BANNER_IMAGE = { uri: '/accueil-desert.webp' };
const BANNER_VEIL = ['rgba(27, 20, 5, 0.35)', 'rgba(27, 20, 5, 0.7)'] as const;

// La bannière du désert reste SOMBRE (photo + voile) même dans le thème clair : ses textes restent clairs, et ses pastilles sombres.
const BANNER_GOLD = '#f1d48a';
const BANNER_TEXT = '#f4efe4';
const BANNER_CHIP = 'rgba(27, 20, 5, 0.78)';

const CHAD_YELLOW = '#FECB00';
const CHAD_RED = '#D21034';
// Sur le fond bleu du site, le bleu et le rouge du drapeau sont trop sombres pour du texte :
// l'accroche utilise leurs teintes claires (le jaune reste celui du drapeau).
const TAGLINE_BLUE = '#6EA4FF';
const TAGLINE_RED = '#FF7A8C';

export function HomeScreen() {
  useWebPageMeta(
    'Albasse Shopping – Boutique en ligne au Tchad',
    "Boutique en ligne au Tchad : mode, chaussures, montres, parfums et plus. Prix en FCFA, livraison dans tout le Tchad, paiement à la livraison à N'Djamena."
  );
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { products: allProducts, isLoading } = useProducts();
  const products = allProducts.filter((p) => p.is_active);
  // sous-catégories : l'accueil montre les catégories PRINCIPALES ; les articles d'une sous-catégorie comptent dans la section de leur catégorie principale
  const { categories, mainCategories, rootIdOf } = useCategories();
  const { settings } = useStoreSettings();
  const [menuOpen, setMenuOpen] = useState(false); // menu ☰ : profil + points, puis les catégories une à une (components/SideMenu)
  const { width } = useWindowDimensions();
  const hasAdItems = settings.left_ad_items.length > 0 || settings.right_ad_items.length > 0;
  const showMobileAds = hasAdItems;
  const phoneAds = width < 700;
  const gridColumns = width >= 700 ? 4 : 2;

  // La Vente flash (24 h) et les Promotions de Zara disparaissent toutes seules à leur fin ; l'ancien prix n'est montré que pour elles (lib/promotions)
  const [now, setNow] = useState(() => Date.now());
  const nextChange = nextPromoChange(allProducts, now);
  useEffect(() => {
    if (nextChange === null) return;
    const id = setTimeout(() => setNow(Date.now()), Math.min(Math.max(nextChange - Date.now() + 500, 500), 2_000_000_000));
    return () => clearTimeout(id);
  }, [nextChange]);
  const { items: flashSale, endsAt: flashEndsAt } = activeFlash(products, now);
  const { items: promoAll, endsAt: promoEndsAt } = activePromotions(products, now);
  const promoItems = promoAll.slice(0, 12);
  // 4 articles par catégorie (dans l'ordre choisi par l'admin) ; le reste est dans la catégorie
  const sections = buildHomeSections(mainCategories, products, undefined, rootIdOf);
  const promoEndLabel = promoEndsAt ? new Date(promoEndsAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Africa/Ndjamena' }) : '';
  // saison fraîche (jusqu'à fin décembre) : les vrais blousons et manteaux en vente, la plus grande remise réelle d'abord (jamais un porte-manteau)
  const coldPicks = coldSeasonActive() ? coldSeasonPicks(products, (p) => ({ name: p.name, price: p.price, compareAt: p.compare_at_price, stock: p.stock, hasImage: !!p.images?.[0] }), 6) : [];

  // largeur du cadre « SERVICE QUALITÉ GARANTIE » : l'horloge a exactement la même (elle ne le dépasse jamais)
  const [tagWidth, setTagWidth] = useState(0);

  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ])
    ).start();
  }, []);
  const glowRadius = glow.interpolate({ inputRange: [0, 1], outputRange: [4, 16] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  const blink = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 1, duration: 500, useNativeDriver: false }),
        Animated.timing(blink, { toValue: 0, duration: 500, useNativeDriver: false }),
      ])
    ).start();
  }, []);
  const blinkOpacity = blink.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  // la pastille rouge « LIVE » pulse doucement en taille (jamais en transparence : le mot reste toujours lisible)
  const liveScale = blink.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });

  // vrai nombre de personnes en ligne (lib/onlineCount), relu toutes les 30 s ; caché tant que la base ne répond pas
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => fetchOnlineCount().then((n) => alive && setOnlineCount(n));
    load();
    const interval = setInterval(load, ONLINE_REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <WebPushBanner whenInstalled />
      {/* langue à gauche, nombre en ligne au milieu, cloche à droite */}
      <View style={styles.topBar}>
        <View style={styles.topBarSide}>
          <MenuButton onPress={() => setMenuOpen(true)} />
          <View style={{ marginLeft: 8 }}>
            <LanguageSwitcher />
          </View>
        </View>
        {onlineCount !== null && (
          <View style={styles.visitorsPill} testID="home-online">
            <Animated.View style={[styles.liveTag, { transform: [{ scale: liveScale }] }]} testID="home-live-tag">
              <Text style={styles.liveTagText}>LIVE</Text>
            </Animated.View>
            <Text style={styles.visitorsText} testID="home-online-text">{onlineLabel(onlineCount)}</Text>
          </View>
        )}
        <View style={[styles.topBarSide, styles.topBarSideRight]}>
          <CustomerNotificationBell />
        </View>
      </View>

      <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} categories={categories} />

      <View style={styles.independenceBanner}>
        <ChadFlag width={26} height={18} />
        <Text style={styles.independenceText}>
          🛍️ Première plateforme de vente en ligne au Tchad
        </Text>
        <ChadFlag width={26} height={18} />
      </View>

      <LinearGradient
        colors={[colors.panelAlt, colors.background]}
        style={styles.banner}
      >
        {/* l'image de fond et son voile, derrière le titre (décor : rien à lire pour un lecteur d'écran) */}
        <Image
          source={BANNER_IMAGE}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ left: '70%', top: '8%' }}
          accessible={false}
          alt=""
          testID="home-banner-image"
        />
        <LinearGradient colors={BANNER_VEIL} style={StyleSheet.absoluteFill} pointerEvents="none" />
        {/* seul <h1> de la page (web) : accessibilityRole="header" sans niveau devient un vrai <h1> (react-native-web) */}
        <View accessibilityRole="header">
          <Text style={styles.brand}>ALBASSE</Text>
          <Text style={styles.brandSub}>SHOPPING</Text>
        </View>
        <BlackFridayBadge style={styles.homeBlackFridayBadge} />
        <View style={styles.taglineFrame} testID="home-tagline" onLayout={(e) => setTagWidth(e.nativeEvent.layout.width)}>
          <View style={styles.taglineRow}>
            <Animated.Text
              style={[
                styles.taglineWord,
                { color: TAGLINE_BLUE, textShadowColor: TAGLINE_BLUE, textShadowRadius: glowRadius },
              ]}
            >
              SERVICE
            </Animated.Text>
            <Animated.Text
              style={[
                styles.taglineWord,
                { color: CHAD_YELLOW, textShadowColor: CHAD_YELLOW, textShadowRadius: glowRadius },
              ]}
            >
              QUALITÉ
            </Animated.Text>
            <Animated.Text
              style={[
                styles.taglineWord,
                { color: TAGLINE_RED, textShadowColor: TAGLINE_RED, textShadowRadius: glowRadius },
              ]}
            >
              GARANTIE
            </Animated.Text>
          </View>
        </View>
        {/* heure locale des villes du Tchad, une ville toutes les 10 secondes, de la largeur du cadre ci-dessus (demande du patron) */}
        <View style={styles.clockWrap}>
          <CityClock width={tagWidth} />
        </View>
      </LinearGradient>

      {/* Phase 4: Trust badges - Security, verification, shipping */}
      <TrustBadges />

      {/* une seule ligne qui défile, sans titre « Catégories » (demande du patron) */}
      <View style={styles.categoriesSection} testID="home-categories">
        <FlatList
          data={mainCategories}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <CategoryTile category={item} />}
          initialNumToRender={50}
        />
      </View>

      {/* publicité de Zara (si l'admin lui confie les publicités) : un vrai article, des faits vrais seulement */}
      <ZaraAdCard products={products} categories={categories} />

      {/* le petit sondage (docs/sondage-client.md) : juste sous l'annonce de Zara, pour ne pas repousser le haut de l'accueil ni l'annonce */}
      <SurveyCard />

      {showMobileAds && (
        // téléphone : chaque bande de publicité prend toute la largeur, plus haute (les photos se voient en grand)
        <View style={[styles.mobileAdsSection, phoneAds && styles.mobileAdsStacked]} testID="home-ads">
          {settings.left_ad_items.length > 0 && (
            <View style={phoneAds ? undefined : { flex: 1 }}>
              <SideAdBanner items={settings.left_ad_items} height={phoneAds ? 150 : 120} />
            </View>
          )}
          {settings.right_ad_items.length > 0 && (
            <View style={phoneAds ? undefined : { flex: 1 }}>
              <SideAdBanner items={settings.right_ad_items} height={phoneAds ? 150 : 120} />
            </View>
          )}
        </View>
      )}

      {flashSale.length > 0 && flashEndsAt && (
        <View style={styles.flashSection} testID="home-flash">
          <View style={styles.flashHeader}>
            <View>
              <Animated.View
                style={[
                  styles.flashBadge,
                  {
                    shadowColor: CHAD_RED,
                    shadowRadius: glowRadius,
                    shadowOpacity: glowOpacity,
                    shadowOffset: { width: 0, height: 0 },
                    opacity: blinkOpacity,
                  },
                ]}
              >
                <Text style={styles.flashBadgeText}>⚡ VENTE FLASH</Text>
              </Animated.View>
              <Text style={styles.flashSubtitle}>Offres limitées dans le temps</Text>
            </View>
            <CountdownTimer endsAt={flashEndsAt} onExpire={() => setNow(Date.now())} />
          </View>
          <FlatList
            data={flashSale}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: spacing.md }}
            renderItem={({ item }) => (
              <View style={{ marginRight: spacing.md }}>
                <ProductCard product={item} />
              </View>
            )}
          />
        </View>
      )}

      {promoItems.length > 0 && (
        <View style={styles.coldSection} testID="home-promotions">
          <View style={styles.coldHeader}>
            <Text style={styles.coldBadge}>🏷️ PROMOTIONS</Text>
            <Text style={styles.coldSubtitle}>{`Prix réduits jusqu’au ${promoEndLabel}`}</Text>
          </View>
          <FlatList
            data={promoItems}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: spacing.md }}
            renderItem={({ item }) => (
              <View style={{ marginRight: spacing.md }}>
                <ProductCard product={item} />
              </View>
            )}
          />
        </View>
      )}

      {coldPicks.length > 0 && (
        <View style={styles.coldSection} testID="home-cold-season">
          <View style={styles.coldHeader}>
            <Text style={styles.coldBadge}>🧥 SAISON FRAÎCHE</Text>
            <Text style={styles.coldSubtitle}>Blousons et manteaux</Text>
          </View>
          <FlatList
            data={coldPicks}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: spacing.md }}
            renderItem={({ item }) => (
              <View style={{ marginRight: spacing.md }}>
                <ProductCard product={item} />
              </View>
            )}
          />
        </View>
      )}

      {/* juste sous les cartes (vente flash, saison fraîche) : elles ont déjà leur marge en bas */}
      <Pressable
        style={[styles.travelBanner, (flashSale.length > 0 && flashEndsAt) || coldPicks.length > 0 ? styles.travelAfterFlash : null]}
        onPress={() => navigation.navigate('Travel')}
      >
        <Text style={styles.travelIcon}>✈️</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.travelTitle}>Voyage — Billet d'avion</Text>
          <Text style={styles.travelSubtitle} numberOfLines={1}>
            Réservez en quelques clics
          </Text>
        </View>
        <Text style={styles.travelArrow}>→</Text>
      </Pressable>

      {/* une section par catégorie : ses 4 premiers articles, puis un bouton vers les autres (demande du patron) */}
      <View style={styles.collectionSection} testID="home-sections">
        {sections.map(({ category, items, total, rest }, sectionIndex) => (
          <React.Fragment key={category.id}>
          <View style={styles.categorySection} testID={`home-section-${category.slug}`}>
            <Pressable
              style={styles.categoryHeader}
              onPress={() => navigation.navigate('Category', { slug: category.slug })}
              accessibilityRole="button"
              accessibilityLabel={`${category.name} : voir les ${total} articles`}
              testID={`home-section-title-${category.slug}`}
            >
              <Text style={styles.categoryTitle} numberOfLines={1}>{category.name}</Text>
              <Text style={styles.categoryCount}>{articleCount(total)}</Text>
            </Pressable>
            <View style={styles.grid}>
              {items.map((p) => (
                <ProductCard key={p.id} product={p} columns={gridColumns} />
              ))}
            </View>
            {rest > 0 && (
              <Pressable
                style={styles.moreButton}
                onPress={() => navigation.navigate('Category', { slug: category.slug })}
                accessibilityRole="button"
                testID={`home-more-${category.slug}`}
              >
                <Text style={styles.moreText}>{moreLabel(rest)}</Text>
                <Text style={styles.moreArrow}>→</Text>
              </Pressable>
            )}
          </View>
          {/* « Annonce » ciblée de Zara, comme une vraie pub dans le fil (si l'admin lui confie les publicités) : après la première catégorie */}
          {sectionIndex === 0 && <TargetedAdCard products={products} categories={categories} />}
          {/* « Albasse TV » : la dernière vidéo de la chaîne YouTube démarre seule, sans le son ; juste après l'affiche
              « Vos articles préférés » (demande du patron, 22 novembre 2026) ; sans affiche : après la 1re catégorie */}
          {sectionIndex === 0 && <AlbasseTV style={styles.albasseTv} />}
          </React.Fragment>
        ))}
        {products.length > 0 && (
          <Pressable style={styles.allButton} onPress={() => navigation.navigate('Category', { slug: 'tous' })} accessibilityRole="button" testID="home-all-articles">
            <Text style={styles.allText}>{`Voir tous les articles (${products.length})`}</Text>
          </Pressable>
        )}
        {isLoading && <Text style={styles.loading}>Chargement…</Text>}
      </View>

      <StoreFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.panelAlt,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  topBarSide: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topBarSideRight: { justifyContent: 'flex-end' },
  visitorsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveTag: {
    backgroundColor: '#d8232a',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  liveTagText: { color: '#ffffff', fontFamily: fonts.bodyBold, fontSize: 8.5, letterSpacing: 1 },
  visitorsText: { color: colors.creamMuted, fontFamily: fonts.bodyMedium, fontSize: 10.5 },
  independenceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.panel,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
  },
  independenceText: {
    color: colors.goldLight,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    textAlign: 'center',
    flexShrink: 1,
  },
  banner: {
    paddingVertical: 30,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    overflow: 'hidden',
  },
  homeBlackFridayBadge: { marginTop: 10 },
  clockWrap: { marginTop: 12 },
  brand: {
    fontFamily: fonts.displayBold,
    fontSize: 34,
    color: BANNER_GOLD,
    letterSpacing: 4,
  },
  brandSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: BANNER_TEXT,
    letterSpacing: 8,
    marginTop: 6,
  },
  taglineFrame: {
    marginTop: 22,
    borderWidth: 1.5,
    borderColor: colors.gold,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: BANNER_CHIP,
  },
  taglineRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  taglineWord: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    letterSpacing: 1,
    textShadowOffset: { width: 0, height: 0 },
  },
  flashSection: { marginTop: spacing.lg },
  flashHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  flashBadge: {
    backgroundColor: CHAD_RED,
    borderWidth: 2,
    borderColor: colors.cream,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    elevation: 6,
  },
  flashBadgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.cream,
    letterSpacing: 1,
  },
  flashSubtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.creamFaint, marginTop: 6 },
  coldSection: { marginTop: spacing.lg },
  coldHeader: { paddingHorizontal: spacing.md, marginBottom: spacing.md },
  coldBadge: { fontFamily: fonts.displayBold, fontSize: 17, color: colors.goldLight, letterSpacing: 1 },
  coldSubtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.creamFaint, marginTop: 4 },
  collectionSection: { marginTop: spacing.md, paddingHorizontal: spacing.md },
  categorySection: { marginBottom: spacing.lg },
  albasseTv: { marginHorizontal: 0, marginTop: spacing.sm, marginBottom: spacing.lg },
  categoryHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.md },
  categoryTitle: { flexShrink: 1, fontFamily: fonts.display, fontSize: 20, color: colors.cream },
  categoryCount: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.creamFaint },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  moreText: { color: colors.gold, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  moreArrow: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 16 },
  allButton: { alignItems: 'center', backgroundColor: colors.gold, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: spacing.md, marginTop: spacing.sm },
  allText: { color: colors.ink, fontFamily: fonts.bodyBold, fontSize: 15 },
  // les catégories remontent juste sous le bandeau ALBASSE SHOPPING
  categoriesSection: { marginTop: spacing.md, paddingHorizontal: spacing.md },
  mobileAdsSection: { flexDirection: 'row', marginTop: spacing.lg, paddingHorizontal: spacing.md, gap: spacing.md },
  mobileAdsStacked: { flexDirection: 'column', gap: spacing.sm },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.cream,
    marginBottom: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  travelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold,
    borderRadius: radius.lg,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    gap: 12,
  },
  travelAfterFlash: { marginTop: 0 },
  travelIcon: { fontSize: 22 },
  travelTitle: { color: colors.ink, fontFamily: fonts.bodyBold, fontSize: 15 },
  travelSubtitle: { color: colors.ink, fontFamily: fonts.bodyMedium, fontSize: 12, marginTop: 2, opacity: 0.75 },
  travelArrow: { color: colors.ink, fontSize: 18, fontFamily: fonts.bodyBold },
  loading: { color: colors.creamFaint, fontFamily: fonts.body, textAlign: 'center', marginTop: 12 },
});
