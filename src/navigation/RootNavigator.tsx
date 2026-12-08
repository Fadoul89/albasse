import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer, DarkTheme, getStateFromPath } from '@react-navigation/native';
import { navigationRef } from './navigationRef';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { colors } from '../theme';
import { Assistant } from '../components/Assistant';
import { AdminOrderAlert } from '../components/AdminOrderAlert';
import { AppDownloadBanner } from '../components/AppDownloadBanner';
import { RecentPurchasesTicker } from '../components/RecentPurchasesTicker';
import { trackPageView } from '../lib/analytics';
import { startShortcutInstallTracking, trackAppInstallIfNeeded } from '../lib/appInstallTracking';
import { captureInviteCodeFromUrl, trackInviteAppOpen } from '../lib/friendInvitesApi';
import { recordPushClickFromUrl } from '../lib/pushClicks';
import { initBrowsingTracker } from '../lib/browsingTracker';
import { isIosDevice, isRunningAsInstalledPwa } from '../lib/pwaInstallPrompt';
import { hasWebPushPermission, isWebPushSupported, subscribeToWebPush, syncWebPushSubscription } from '../lib/webPushSubscription';
import { useAuthStore } from '../store/authStore';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { mustSignUp, wallCovers } from '../lib/accountWall';
import { AccountWall } from '../components/AccountWall';
import { isSinglePage } from '../lib/singlePage';
import { TabNavigator } from './TabNavigator';
import { CategoryScreen } from '../screens/CategoryScreen';
import { ProductScreen } from '../screens/ProductScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { TravelScreen } from '../screens/TravelScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { ResetPasswordScreen } from '../screens/auth/ResetPasswordScreen';
import { AdminProductsScreen } from '../screens/admin/AdminProductsScreen';
import { AdminProductFormScreen } from '../screens/admin/AdminProductFormScreen';
import { AdminOrdersScreen } from '../screens/admin/AdminOrdersScreen';
import { AdminTravelRequestsScreen } from '../screens/admin/AdminTravelRequestsScreen';
import { AdminCategoriesScreen } from '../screens/admin/AdminCategoriesScreen';
import { AdminPaymentSettingsScreen } from '../screens/admin/AdminPaymentSettingsScreen';
import { AdminCustomersScreen } from '../screens/admin/AdminCustomersScreen';
import { AdminCustomerDetailScreen } from '../screens/admin/AdminCustomerDetailScreen';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminHackerDashboardScreen } from '../screens/admin/AdminHackerDashboardScreen';
import { AdminSourcePerformanceScreen } from '../screens/admin/AdminSourcePerformanceScreen';
import { AdminZaraStatsScreen } from '../screens/admin/AdminZaraStatsScreen';
import { AdminMarketingAIScreen } from '../screens/admin/AdminMarketingAIScreen';
import { AdminMarketingScreen } from '../screens/admin/AdminMarketingScreen';
import { AdminBrowsingScreen } from '../screens/admin/AdminBrowsingScreen';
import { AdminCallbacksScreen } from '../screens/admin/AdminCallbacksScreen';
import { AdminAbandonedCartsScreen } from '../screens/admin/AdminAbandonedCartsScreen';
import { AdminNotificationsScreen } from '../screens/admin/AdminNotificationsScreen';
import { AdminPromotionsScreen } from '../screens/admin/AdminPromotionsScreen';
import { AdminZaraSeoScreen } from '../screens/admin/AdminZaraSeoScreen';
import { SmartPromotionPopup } from '../components/SmartPromotionPopup';
import { WheelPopup } from '../components/WheelPopup';
import { WHEEL_ENABLED } from '../lib/featureFlags';
import { AppDownloadPopup } from '../components/AppDownloadPopup';
import { LogoUpdateGuide } from '../components/LogoUpdateGuide';
import { IosInstallGuide } from '../components/IosInstallGuide';
import { GlowBorder } from '../components/GlowBorder';
import { AdminStoreSettingsScreen } from '../screens/admin/AdminStoreSettingsScreen';
import { ContactScreen } from '../screens/ContactScreen';
import { CustomerNotificationsScreen } from '../screens/CustomerNotificationsScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { FavoritesSync } from '../components/FavoritesSync';
import { AdminCitiesScreen } from '../screens/admin/AdminCitiesScreen';
import { PrivacyPolicyScreen } from '../screens/PrivacyPolicyScreen';
import { ReturnPolicyScreen } from '../screens/ReturnPolicyScreen';
import { TermsScreen } from '../screens/TermsScreen';
import { NotFoundScreen } from '../screens/NotFoundScreen';
import { AdminSecurityScreen } from '../screens/admin/AdminSecurityScreen';
import { AdminMfaGate } from '../components/AdminMfaGate';
import { useMfaStore } from '../store/mfaStore';
import { InstallScreen } from '../screens/InstallScreen';
import { UnsubscribeScreen } from '../screens/UnsubscribeScreen';
import { InvoiceScreen } from '../screens/InvoiceScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { AdminMessagesScreen } from '../screens/admin/AdminMessagesScreen';
import { AffiliateApplyScreen } from '../screens/AffiliateApplyScreen';
import { AffiliateDashboardScreen } from '../screens/AffiliateDashboardScreen';
import { AffiliateProductsScreen } from '../screens/AffiliateProductsScreen';
import { OrderConfirmationScreen } from '../screens/OrderConfirmationScreen';
import { AdminBestLeadsScreen } from '../screens/admin/AdminBestLeadsScreen';
import { WheelScreen } from '../screens/WheelScreen';
import { AdminWheelScreen } from '../screens/admin/AdminWheelScreen';
import { InviteFriendsScreen } from '../screens/InviteFriendsScreen';
import { AdminInvitesScreen } from '../screens/admin/AdminInvitesScreen';
import { AdminPartnersScreen } from '../screens/admin/AdminPartnersScreen';
import { AdminZaraSettingsScreen } from '../screens/admin/AdminZaraSettingsScreen';
import { AdminAffiliatesScreen } from '../screens/admin/AdminAffiliatesScreen';
import { AdminAffiliateSettingsScreen } from '../screens/admin/AdminAffiliateSettingsScreen';
import { AdminAffiliateCommissionsScreen } from '../screens/admin/AdminAffiliateCommissionsScreen';
import { PaymentRetourScreen } from '../screens/PaymentRetourScreen';
import { MerciScreen } from '../screens/MerciScreen';
import type { LinkingOptions } from '@react-navigation/native';

const Stack = createNativeStackNavigator<RootStackParamList>();

// site « page unique » : « / » (et /cafe, /vitalite-energie-homme) ouvre la page café ; le vrai site garde son accueil (il n'a plus de page /cafe)
const SINGLE = isSinglePage();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [],
  config: {
    screens: {
      Tabs: {
        screens: {
          Home: SINGLE ? { path: '', alias: ['cafe', 'vitalite-energie-homme'] } : '',
          Search: 'recherche',
          // plus de panier : l'onglet « Commandes » le remplace (les anciens liens /panier y mènent)
          Orders: { path: 'mes-commandes', alias: ['panier'] },
          Account: 'compte',
        },
      },
      Category: 'categorie/:slug',
      Product: 'produit/:slug',
      Checkout: 'commande',
      Travel: 'voyage',
      // le lien à donner dans les publicités : albasseshopping.com/installer (ou /app)
      Install: { path: 'installer', alias: ['app'] },
      // lien « Me désinscrire » des e-mails publicitaires
      Unsubscribe: 'desinscription',
      // facture électronique d'une commande (le client voit les siennes, l'administrateur toutes)
      Invoice: 'facture/:orderId',
      Login: 'connexion',
      Register: 'inscription',
      ForgotPassword: 'mot-de-passe-oublie',
      ResetPassword: 'reinitialiser-mot-de-passe',
      AdminDashboard: 'admin/tableau-de-bord',
      AdminHackerDashboard: 'admin/tableau-de-bord-hacker',
      AdminSourcePerformance: 'admin/performance-par-source',
      AdminZaraStats: 'admin/statistiques-zara',
      AdminMarketingAI: 'admin/zara-marketing',
      AdminMarketing: 'admin/assistant-marketing',
      AdminBrowsing: 'admin/suivi-navigation',
      AdminCallbacks: 'admin/rappels',
      AdminAbandonedCarts: 'admin/paniers-abandonnes',
      AdminNotifications: 'admin/notifications',
      AdminPromotions: 'admin/promotions',
      AdminZaraSeo: 'admin/zara-seo',
      AdminProducts: 'admin/produits',
      AdminProductForm: 'admin/produits/edition',
      AdminOrders: 'admin/commandes',
      AdminTravelRequests: 'admin/voyage',
      AdminCategories: 'admin/categories',
      AdminPaymentSettings: 'admin/paiement',
      AdminCustomers: 'admin/clients',
      AdminCustomerDetail: 'admin/clients/:userId',
      AdminStoreSettings: 'admin/parametres/contact',
      Contact: 'contact',
      CustomerNotifications: 'notifications',
      NotificationSettings: 'compte/notifications',
      Favorites: 'mes-favoris',
      AdminCities: 'admin/livraison-villes',
      PrivacyPolicy: 'confidentialite',
      ReturnPolicy: 'conditions-de-retour',
      Terms: 'conditions-generales',
      Messages: 'mes-messages',
      AdminMessages: 'admin/messages',
      AffiliateApply: 'devenir-affilie',
      AffiliateDashboard: 'espace-affilie',
      AffiliateProducts: 'espace-affilie/produits',
      OrderConfirmation: 'commande/confirmation',
      PaymentRetour: 'paiement/retour',
      Merci: 'merci',
      AdminBestLeads: 'admin/meilleurs-clients',
      Wheel: 'roue-de-la-chance',
      AdminWheel: 'admin/roue-de-la-chance',
      InviteFriends: 'inviter-mes-amis',
      AdminInvites: 'admin/parrainages',
      AdminPartners: 'admin/partenaires',
      AdminZaraSettings: 'admin/parametres-zara',
      AdminAffiliates: 'admin/affilies',
      AdminAffiliateSettings: 'admin/affilies/reglages',
      AdminAffiliateCommissions: 'admin/affilies/commissions',
      AdminSecurity: 'admin/securite',
      // toute autre adresse : la page « Introuvable » (le serveur répond aussi 404, voir netlify/edge-functions/not-found.ts)
      NotFound: '*',
    },
  },
};

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.background,
    primary: colors.gold,
    text: colors.cream,
    border: colors.border,
  },
};

// Retient la page demandee au tout premier chargement (ex: lien produit partage)
// avant que le mur de connexion ne l'efface, pour y revenir apres connexion.
const initialPendingPath =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? window.location.pathname + window.location.search
    : null;
const IGNORED_REDIRECT_PATHS = ['/', '/connexion', '/inscription'];

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);
  const myId = useAuthStore((s) => s.profile?.id ?? null);
  // double vérification des admins : l'écran « Code de vérification » tant que l'admin ne l'a pas tapé (components/AdminMfaGate)
  const isAdmin = useAuthStore((s) => !!s.profile?.is_admin);
  const mfaStatus = useMfaStore((s) => s.status);
  const mfaGate = isAuthenticated && isAdmin && mfaStatus === 'code';
  useEffect(() => {
    useMfaStore.getState().check(isAuthenticated && isAdmin);
  }, [myId, isAdmin, isAuthenticated]);
  const wasAuthenticated = useRef(isAuthenticated);
  const { settings, isLoading: settingsLoading } = useStoreSettings();
  const [routeName, setRouteName] = useState<string | undefined>();
  // compte obligatoire : le visiteur sans compte voit l'écran « Créez votre compte » (sauf connexion, inscription, confidentialité,
  // contact…), et ni Zara ni les fenêtres de promotion / d'installation
  const signUpFirst = mustSignUp({
    required: settings.account_required,
    settingsLoading,
    authLoading,
    isAuthenticated,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
  });
  // site « page unique » : ni mur de connexion, ni bandeaux, ni fenêtres, ni Zara (tout cela porte le nom d'Albasse Shopping)
  const showWall = !SINGLE && signUpFirst && wallCovers(routeName);
  const noteRoute = () => setRouteName(navigationRef.getCurrentRoute()?.name);

  // Parrainage : le code du lien d'invitation (?invite=…) est gardé 30 jours sur le téléphone (docs/parrainage.md)
  useEffect(() => {
    captureInviteCodeFromUrl();
  }, []);

  // Parrainage : l'application installée s'ouvre avec ce client connecté : la base le note, une seule fois (c'est ce qui fait compter un ami)
  useEffect(() => {
    if (isAuthenticated) trackInviteAppOpen(myId);
  }, [isAuthenticated, myId]);

  useEffect(() => {
    trackAppInstallIfNeeded();
    startShortcutInstallTracking();
    recordPushClickFromUrl();
    initBrowsingTracker();
    // Pour les visiteurs qui ont deja installe le raccourci (PWA) : on
    // propose l'activation des notifications a l'ouverture plutot que
    // d'attendre qu'ils reinstallent.
    // Pas sur iPhone : Apple refuse la demande sans toucher du visiteur, c'est
    // le bandeau « Activer » de la page d'accueil qui s'en charge.
    if (isRunningAsInstalledPwa() && !isIosDevice() && isWebPushSupported() && !hasWebPushPermission()) {
      subscribeToWebPush();
    }
    // Autorisation deja accordee mais abonnement jamais arrive sur le site : on le renvoie.
    syncWebPushSubscription();
  }, []);

  useEffect(() => {
    if (
      !wasAuthenticated.current &&
      isAuthenticated &&
      initialPendingPath &&
      !IGNORED_REDIRECT_PATHS.includes(initialPendingPath) &&
      navigationRef.isReady()
    ) {
      const state = getStateFromPath(initialPendingPath, linking.config);
      if (state) navigationRef.reset(state);
    }
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated]);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      documentTitle={{ enabled: false }}
      linking={linking}
      onReady={noteRoute}
      onStateChange={() => {
        trackPageView();
        noteRoute();
      }}
    >
      <View style={styles.root}>
        {!signUpFirst && !SINGLE && (
          <SafeAreaView edges={['top']} style={styles.tickerSafeArea}>
            <AppDownloadBanner />
            <RecentPurchasesTicker />
          </SafeAreaView>
        )}
        <View style={styles.stackWrap}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Tabs" component={TabNavigator} />
            <Stack.Screen name="Category" component={CategoryScreen} />
            <Stack.Screen name="Product" component={ProductScreen} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} />
            <Stack.Screen name="Travel" component={TravelScreen} />
            <Stack.Screen name="Install" component={InstallScreen} />
            <Stack.Screen name="Unsubscribe" component={UnsubscribeScreen} />
            <Stack.Screen name="Invoice" component={InvoiceScreen} />
            <Stack.Screen name="Login" component={LoginScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="AdminProducts" component={AdminProductsScreen} />
            <Stack.Screen name="AdminProductForm" component={AdminProductFormScreen} />
            <Stack.Screen name="AdminOrders" component={AdminOrdersScreen} />
            <Stack.Screen name="AdminTravelRequests" component={AdminTravelRequestsScreen} />
            <Stack.Screen name="AdminCategories" component={AdminCategoriesScreen} />
            <Stack.Screen name="AdminPaymentSettings" component={AdminPaymentSettingsScreen} />
            <Stack.Screen name="AdminCustomers" component={AdminCustomersScreen} />
            <Stack.Screen name="AdminCustomerDetail" component={AdminCustomerDetailScreen} />
            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
            <Stack.Screen name="AdminHackerDashboard" component={AdminHackerDashboardScreen} />
            <Stack.Screen name="AdminSourcePerformance" component={AdminSourcePerformanceScreen} />
            <Stack.Screen name="AdminZaraStats" component={AdminZaraStatsScreen} />
            <Stack.Screen name="AdminMarketingAI" component={AdminMarketingAIScreen} />
            <Stack.Screen name="AdminMarketing" component={AdminMarketingScreen} />
            <Stack.Screen name="AdminBrowsing" component={AdminBrowsingScreen} />
            <Stack.Screen name="AdminCallbacks" component={AdminCallbacksScreen} />
            <Stack.Screen name="AdminAbandonedCarts" component={AdminAbandonedCartsScreen} />
            <Stack.Screen name="AdminNotifications" component={AdminNotificationsScreen} />
            <Stack.Screen name="AdminPromotions" component={AdminPromotionsScreen} />
            <Stack.Screen name="AdminZaraSeo" component={AdminZaraSeoScreen} />
            <Stack.Screen name="AdminStoreSettings" component={AdminStoreSettingsScreen} />
            <Stack.Screen name="Contact" component={ContactScreen} />
            <Stack.Screen name="CustomerNotifications" component={CustomerNotificationsScreen} />
            <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
            <Stack.Screen name="Favorites" component={FavoritesScreen} />
            <Stack.Screen name="AdminCities" component={AdminCitiesScreen} />
            <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ReturnPolicy" component={ReturnPolicyScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Terms" component={TermsScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="NotFound" component={NotFoundScreen} />
            <Stack.Screen name="AdminSecurity" component={AdminSecurityScreen} />
            <Stack.Screen name="Messages" component={MessagesScreen} />
            <Stack.Screen name="AdminMessages" component={AdminMessagesScreen} />
            <Stack.Screen name="AffiliateApply" component={AffiliateApplyScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="AffiliateDashboard" component={AffiliateDashboardScreen} />
            <Stack.Screen name="AffiliateProducts" component={AffiliateProductsScreen} />
            <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
            <Stack.Screen name="AdminBestLeads" component={AdminBestLeadsScreen} />
            <Stack.Screen name="Wheel" component={WheelScreen} />
            <Stack.Screen name="AdminWheel" component={AdminWheelScreen} />
            <Stack.Screen name="InviteFriends" component={InviteFriendsScreen} />
            <Stack.Screen name="AdminInvites" component={AdminInvitesScreen} />
            <Stack.Screen name="AdminPartners" component={AdminPartnersScreen} />
            <Stack.Screen name="AdminZaraSettings" component={AdminZaraSettingsScreen} />
            <Stack.Screen name="AdminAffiliates" component={AdminAffiliatesScreen} />
            <Stack.Screen name="AdminAffiliateSettings" component={AdminAffiliateSettingsScreen} />
            <Stack.Screen name="AdminAffiliateCommissions" component={AdminAffiliateCommissionsScreen} />
            <Stack.Screen name="PaymentRetour" component={PaymentRetourScreen} />
            <Stack.Screen name="Merci" component={MerciScreen} />
          </Stack.Navigator>
          {showWall && <AccountWall />}
        </View>
        <FavoritesSync />
        {!mfaGate && <AdminOrderAlert />}
        {/* le tutoriel iPhone reste disponible sans compte : la page /installer le demande aux visiteurs qui n'ont pas encore de compte */}
        {!SINGLE && <IosInstallGuide />}
        {/* ne dépend pas du mur « compte obligatoire » : vise ceux qui ont DÉJÀ l'app installée, pas les nouveaux visiteurs */}
        {!SINGLE && !mfaGate && <LogoUpdateGuide />}
        {!signUpFirst && !SINGLE && !mfaGate && (
          <>
            <Assistant />
            <SmartPromotionPopup />
            {WHEEL_ENABLED && <WheelPopup />}
            <AppDownloadPopup />
            <GlowBorder />
          </>
        )}
        {/* par-dessus tout (Zara et les fenêtres sont cachées) : l'admin doit taper son code */}
        {mfaGate && <AdminMfaGate />}
      </View>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  tickerSafeArea: { backgroundColor: colors.background },
  stackWrap: { flex: 1 },
});
