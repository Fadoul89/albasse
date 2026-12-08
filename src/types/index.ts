export type CategorySlug = string;

export interface Category {
  id: string;
  slug: CategorySlug;
  name: string;
  image_url: string | null;
  affiliate_commission_rate: number | null;
  // ordre choisi par l'admin (1 = la première) ; absent avant le script add-category-order.sql
  sort_order?: number | null;
  // catégorie principale de cette sous-catégorie (lib/subCategories) ; absent avant le script add-subcategories.sql, vide pour une catégorie principale
  parent_id?: string | null;
}

export interface ProductVariantOption {
  colors: string[];
  sizes: string[];
}

export interface Product {
  id: string;
  category_id: string;
  category?: Category;
  name: string;
  slug: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  images: string[];
  colors: string[];
  sizes: string[];
  stock: number;
  is_flash_sale: boolean;
  flash_sale_ends_at: string | null;
  // promotion de Zara (7 jours) et ancien prix mis de côté ; absents tant que add-zara-promotions.sql n'est pas lancé
  promo_ends_at?: string | null;
  old_price_saved?: number | null;
  notify_on_publish: boolean;
  is_active: boolean;
  affiliate_commission_rate: number | null;
  rating: number;
  review_count: number;
  // nombre de « j'aime » (cœurs) de l'article ; absent tant que add-product-likes.sql n'est pas lancé
  likes_count?: number;
  // offre élèves/étudiants appliquée à cet article dans la commande en cours (lib/studentOffer) : le code et le vrai prix normal
  student_offer?: { code: string; list_price: number };
  created_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  avatar_url: string | null;
  full_name: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  profession: string | null;
  // numéro client (AS-000123, lib/clientNumber) ; absent (clé inconnue) tant que add-client-number.sql n'est pas lancé
  client_number?: number;
  // « homme » ou « femme » ; absent (clé inconnue) tant que add-client-gender.sql n'est pas lancé, null tant que le client n'a pas choisi
  gender?: 'homme' | 'femme' | null;
  // « 1998-03-25 » et « celibataire » / « marie » ; absents (clés inconnues) tant que add-client-birth-marital.sql n'est pas lancé, null tant que le client n'a pas répondu
  birth_date?: string | null;
  marital_status?: 'celibataire' | 'marie' | null;
  region: string | null;
  country: string | null;
  address: string | null;
  is_admin: boolean;
  last_login_at: string | null;
  login_count: number;
  banned: boolean;
  fake_order_count: number;
  loyalty_points: number;
  is_affiliate: boolean;
  affiliate_status: 'pending' | 'approved' | 'blocked' | null;
  referral_code: string | null;
  social_link: string | null;
  affiliate_type: string | null;
  affiliate_mobile_money: string | null;
  notify_new_products: boolean;
  notify_promotions: boolean;
  notify_flash_sale: boolean;
  notifications_last_seen_at: string | null;
  telegram_chat_id: number | null;
  created_at: string;
}

export interface CustomerMessage {
  id: string;
  user_id: string;
  admin_id: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface ProductNotification {
  id: string;
  product_id: string;
  title: string;
  message: string;
  created_at: string;
  // présent seulement quand add-push-clicks-auto.sql est lancé
  clicks?: number;
}

export type SanctionAction = 'ban' | 'reactivate';

export interface CustomerSanction {
  id: string;
  user_id: string;
  action: SanctionAction;
  reason: string | null;
  admin_id: string | null;
  created_at: string;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  color: string | null;
  size: string | null;
}

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'airtel_money' | 'moov_money' | 'cash_on_delivery' | 'stripe' | 'moneyfusion';

export interface OrderItem {
  product_id: string;
  product_name: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  color: string | null;
  size: string | null;
  // offre élèves/étudiants (code EE26) : le prix normal et le code, pour l'équipe et la facture ; absents sinon
  list_price?: number;
  promo_code?: string;
}

export interface Order {
  id: string;
  // numéro de commande donné par la base (1, 2, 3…) ; absent tant que add-order-numbers-invoices.sql n'est pas lancé
  order_number?: number;
  user_id: string | null;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_reference: string | null;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  session_id: string | null;
  referrer_source: string | null;
  is_flagged_fake: boolean;
  gift_wrap?: boolean;
  // appareil du client quand la commande a été passée DANS le chat de Zara (rempli par createOrder({ viaAssistant })) : donne droit au cadeau surprise
  assistant_device?: string | null;
  // remise fidélité (−10 % des articles) déjà déduite du total ; absente tant que add-loyalty-discount.sql n'est pas lancé
  loyalty_discount?: number;
  // livraison programmée (N'Djamena) : rendez-vous choisi par le client ; absentes tant que add-scheduled-delivery.sql n'est pas lancé
  delivery_type?: DeliveryType;
  scheduled_for?: string | null;
  created_at: string;
}

export type DeliveryType = 'standard' | 'scheduled';

export type FlightRequestStatus = 'pending' | 'contacted' | 'booked' | 'cancelled';

export interface FlightRequest {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  origin_city: string;
  destination_city: string;
  preferred_airline: string | null;
  departure_date: string;
  return_date: string | null;
  passenger_count: number;
  notes: string;
  status: FlightRequestStatus;
  is_flagged_fake: boolean;
  created_at: string;
}

export interface VisitorSession {
  id: string;
  user_id: string | null;
  visitor_id: string | null;
  started_at: string;
  last_seen_at: string;
  duration_seconds: number;
  page_views: number;
  referrer_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referral_code: string | null;
  created_at: string;
}

export type AffiliateCommissionStatus = 'pending' | 'validated' | 'cancelled';

export interface AffiliateCommission {
  id: string;
  affiliate_id: string;
  order_id: string;
  amount: number;
  status: AffiliateCommissionStatus;
  paid: boolean;
  paid_at: string | null;
  created_at: string;
}

export interface AffiliateCommissionItem {
  id: string;
  commission_id: string;
  affiliate_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  amount: number;
  created_at: string;
}

export interface AffiliateSettings {
  id: number;
  default_commission_rate: number;
  updated_at: string;
}

export interface ProductView {
  id: string;
  session_id: string | null;
  user_id: string | null;
  product_id: string;
  viewed_at: string;
}

export interface CartEvent {
  id: string;
  session_id: string | null;
  user_id: string | null;
  product_id: string;
  created_at: string;
}

export interface SmartPromotion {
  id: string;
  name: string;
  category_id: string | null;
  product_id: string | null;
  gift: string;
  min_purchase: number;
  start_date: string;
  end_date: string;
  end_time: string;
  max_beneficiaries: number | null;
  claimed_count: number;
  message: string;
  image_url: string | null;
  button_text: string;
  is_active: boolean;
  created_at: string;
}

export interface WheelPrize {
  id: string;
  label: string;
  icon: string;
  weight: number;
  is_lose: boolean;
  is_grand_prize: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface WheelSpin {
  id: string;
  user_id: string;
  milestone: number;
  prize_id: string | null;
  prize_label: string;
  created_at: string;
}

export type AdminNotificationType =
  | 'new_order'
  | 'payment_received'
  | 'order_delivered'
  | 'new_customer'
  | 'low_stock';

export interface AdminNotification {
  id: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface CustomerSummary {
  profile: Profile;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  completedOrders: number;
  cancelledOrders: number;
  sessionCount: number;
  totalDurationSeconds: number;
  lastVisitAt: string | null;
  productViewCount: number;
  cartAddCount: number;
  topReferrerSource: string | null;
}

export interface StoreSettings {
  id: number;
  shop_name: string;
  address: string | null;
  postal_code: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  hours: string | null;
  google_maps_url: string | null;
  voiceover_url: string | null;
  // bouton « Commander sur WhatsApp » des fiches produit (absent tant que add-whatsapp-order-toggle.sql n'est pas lancé : affiché)
  whatsapp_order_enabled?: boolean;
  // compte obligatoire à l'entrée du site (absent tant que add-account-required.sql n'est pas lancé : site ouvert)
  account_required?: boolean;
  // e-mails automatiques de commande par Brevo (absent tant que add-order-emails.sql n'est pas lancé : éteints)
  order_emails_enabled?: boolean;
  // e-mails publicitaires aux clients absents depuis 7 jours (absent tant que add-inactive-promo-emails.sql n'est pas lancé : éteints)
  inactive_emails_enabled?: boolean;
  inactive_emails_daily_limit?: number;
  // Telegram aux clients absents depuis 7 jours, pour ceux qui ont lié leur Telegram (absent tant que add-telegram-absent.sql n'est pas lancé : éteint)
  telegram_absent_enabled?: boolean;
  telegram_absent_daily_limit?: number;
  // publicités de Zara à l'écran (accueil + fenêtre de promotion) ; absent tant que add-zara-ads.sql n'est pas lancé : éteintes
  zara_ads_enabled?: boolean;
  // après combien de secondes la publicité de Zara s'affiche (0 à 120) ; absent tant que add-zara-ads-delay.sql n'est pas lancé : 5 secondes
  zara_ads_delay_seconds?: number;
  // Vente flash automatique de Zara (24 h) et son dernier choix ; absents tant que add-zara-promotions.sql n'est pas lancé : éteinte
  zara_auto_flash_enabled?: boolean;
  // notification automatique des nouveaux articles (add-push-new-products-switch.sql) : éteinte par défaut
  push_new_products_enabled?: boolean;
  zara_auto_flash_last?: { at: string; count: number; names?: string[]; note?: string } | null;
  // ligne facultative en bas des factures (NIF, RCCM…) ; absente tant que add-order-numbers-invoices.sql n'est pas lancé
  invoice_legal_line?: string | null;
  left_ad_items: AdItem[];
  right_ad_items: AdItem[];
  // publicité mouvementée du menu ☰ (script add-menu-ad.sql) : absente tant que la colonne n'existe pas
  menu_ad_items?: AdItem[];
  updated_at: string;
}

export interface AdItem {
  image_url: string;
  link: string | null;
}

export interface City {
  id: string;
  name: string;
  is_active: boolean;
  delivery_fee: number | null;
  delivery_agency: string | null;
  sort_order: number;
  created_at: string;
}

export interface PaymentSettings {
  id: number;
  airtel_number: string | null;
  airtel_payment_url: string | null;
  moov_number: string | null;
  moov_payment_url: string | null;
  // nom du titulaire du compte Mobile Money (colonnes pas encore dans la base : le nom ne s'affiche que s'il est enregistré)
  airtel_holder_name?: string | null;
  moov_holder_name?: string | null;
  instructions: string | null;
  updated_at: string;
}
