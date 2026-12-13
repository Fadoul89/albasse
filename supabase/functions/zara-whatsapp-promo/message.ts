// Formatage des messages promotionnels pour WhatsApp

export interface PromoProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price?: number;
  images?: string[];
  is_flash_sale?: boolean;
  flash_sale_ends_at?: string;
}

export function formatPromoMessage(
  clientName: string,
  products: PromoProduct[],
  group: string
): string {
  const greeting = getGroupGreeting(clientName, group);
  let message = greeting;

  message += "\n\n*📍 Nos meilleures promos :*\n";

  products.forEach((product, index) => {
    message += formatProductLine(product, index + 1);
  });

  message += "\n\n";
  message += getCTA(group);

  return message;
}

function getGroupGreeting(clientName: string, group: string): string {
  const greetings: Record<string, string> = {
    loyalty: `Bonjour ${clientName}! 👋\n\nMerci d'être client fidèle d'Albasse Shopping!`,
    new: `Bienvenue chez Albasse Shopping ${clientName}! 🎉\n\nVous êtes nouveau? Découvrez nos meilleures offres!`,
    flash: `${clientName}! ⚡ Flash sale en cours!\n\nNe manquez pas nos offres limitées!`,
    interested: `Bonjour ${clientName}! 💎\n\nVoici ce qui devrait vous plaire!`,
  };

  return greetings[group] || `Bonjour ${clientName}! 👋`;
}

function formatProductLine(product: PromoProduct, index: number): string {
  const hasDiscount =
    product.compare_at_price && product.compare_at_price > product.price;
  const discount = hasDiscount
    ? Math.round(
        ((product.compare_at_price - product.price) / product.compare_at_price) *
          100
      )
    : 0;

  let line = `\n${index}. *${product.name}*\n`;

  if (hasDiscount) {
    line += `   💰 ${formatPrice(product.price)} FCFA\n`;
    line += `   ~~${formatPrice(product.compare_at_price!)}~~ FCFA\n`;
    line += `   🔖 -${discount}%\n`;
  } else {
    line += `   💰 ${formatPrice(product.price)} FCFA\n`;
  }

  if (product.is_flash_sale) {
    const endsAt = product.flash_sale_ends_at
      ? new Date(product.flash_sale_ends_at).toLocaleString("fr-TD")
      : "bientôt";
    line += `   ⚡ FLASH SALE (jusqu'à ${endsAt})\n`;
  }

  if (product.stock !== undefined && product.stock < 5) {
    line += `   ⚠️ Stock limité (${product.stock} restants)\n`;
  }

  line += `   🔗 albasse.td/${product.slug}`;

  return line;
}

function getCTA(group: string): string {
  const ctas: Record<string, string> = {
    loyalty: `*Merci de votre fidélité!* 🙏\n\n📞 Questions? Répondez à ce message\n🛒 Commander: albasse.td\n💳 Paiement à la livraison | 13 ans de confiance`,
    new: `*Prêt à commencer?* 🚀\n\n📞 Besoin d'aide? Contactez-nous\n🛒 Commander: albasse.td\n💳 Paiement à la livraison | Livraison à N'Djamena`,
    flash: `*Dépêchez-vous!* ⏰ Ces offres disparaissent vite!\n\n📞 Avez-vous des questions?\n🛒 Commander: albasse.td\n💳 Paiement à la livraison`,
    interested: `*Vous aimez?* ✨\n\n📞 Parlez-nous de vos préférences\n🛒 Découvrir plus: albasse.td\n💳 Paiement sécurisé à la livraison`,
  };

  return ctas[group] || `📞 Répondez pour plus d'info\n🛒 albasse.td`;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("fr-TD", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}
