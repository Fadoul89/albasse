/**
 * Lazy-loaded screens for code-splitting
 * Non-critical routes load on-demand instead of in the main bundle
 */

import { lazy } from 'react';

// Critical screens (homepage, search, checkout) - loaded immediately
export const CRITICAL_SCREENS = new Set([
  'Home',
  'Search',
  'Product',
  'Category',
  'Checkout',
  'Login',
  'Register',
]);

// Admin screens - lazy loaded
export const lazyAdminScreens = {
  AdminDashboard: lazy(() =>
    import('../screens/admin/AdminDashboardScreen').then((m) => ({
      default: m.AdminDashboardScreen,
    }))
  ),
  AdminProducts: lazy(() =>
    import('../screens/admin/AdminProductsScreen').then((m) => ({
      default: m.AdminProductsScreen,
    }))
  ),
  AdminOrders: lazy(() =>
    import('../screens/admin/AdminOrdersScreen').then((m) => ({
      default: m.AdminOrdersScreen,
    }))
  ),
  AdminCustomers: lazy(() =>
    import('../screens/admin/AdminCustomersScreen').then((m) => ({
      default: m.AdminCustomersScreen,
    }))
  ),
  AdminMarketingAI: lazy(() =>
    import('../screens/admin/AdminMarketingAIScreen').then((m) => ({
      default: m.AdminMarketingAIScreen,
    }))
  ),
};

// Affiliate screens - lazy loaded
export const lazyAffiliateScreens = {
  AffiliateDashboard: lazy(() =>
    import('../screens/AffiliateDashboardScreen').then((m) => ({
      default: m.AffiliateDashboardScreen,
    }))
  ),
  AffiliateProducts: lazy(() =>
    import('../screens/AffiliateProductsScreen').then((m) => ({
      default: m.AffiliateProductsScreen,
    }))
  ),
};

// Policy screens - lazy loaded
export const lazyPolicyScreens = {
  PrivacyPolicy: lazy(() =>
    import('../screens/PrivacyPolicyScreen').then((m) => ({
      default: m.PrivacyPolicyScreen,
    }))
  ),
  ReturnPolicy: lazy(() =>
    import('../screens/ReturnPolicyScreen').then((m) => ({
      default: m.ReturnPolicyScreen,
    }))
  ),
  Terms: lazy(() =>
    import('../screens/TermsScreen').then((m) => ({
      default: m.TermsScreen,
    }))
  ),
};
