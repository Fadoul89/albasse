// Envoi des messages WhatsApp via l'API Cloud API Meta

export interface WhatsAppClientGroup {
  phone_number: string;
  first_name: string;
  client_group: string;
  subscription_status: string;
}

export interface WhatsAppCredentials {
  phoneId: string;
  businessAccountId: string;
  accessToken: string;
}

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

export interface SendResult {
  sent: number;
  failed: number;
  total: number;
  errors: { phone: string; error: string }[];
}

// Appel API WhatsApp Cloud
async function sendWhatsAppMessage(
  phoneId: string,
  accessToken: string,
  phoneNumber: string,
  message: string,
  imageUrl?: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const url = `https://graph.instagram.com/v18.0/${phoneId}/messages`;

  try {
    const payload: Record<string, unknown> = {
      messaging_product: "whatsapp",
      to: phoneNumber,
      type: "text",
      text: {
        body: message,
      },
    };

    // Si une image est fournie, utiliser le type image
    if (imageUrl) {
      payload.type = "image";
      payload.image = {
        link: imageUrl,
      };
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as Record<string, unknown>;

    if (!response.ok) {
      const error = data?.error as Record<string, unknown> | undefined;
      return {
        success: false,
        error: `${error?.message || "Erreur API WhatsApp"}`,
      };
    }

    return {
      success: true,
      messageId: (data?.messages?.[0] as Record<string, unknown>)
        ?.id as string,
    };
  } catch (error) {
    return {
      success: false,
      error: `Erreur réseau : ${error instanceof Error ? error.message : "inconnue"}`,
    };
  }
}

// Délai entre les envois (respecter les limites API)
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendPromotions({
  credentials,
  clients,
  products,
  group,
}: {
  credentials: WhatsAppCredentials;
  clients: WhatsAppClientGroup[];
  products: PromoProduct[];
  group: string;
}): Promise<SendResult> {
  const result: SendResult = {
    sent: 0,
    failed: 0,
    total: clients.length,
    errors: [],
  };

  // Sélectionner les 3 meilleurs produits
  const topProducts = products.slice(0, 3);

  for (const client of clients) {
    // Formater le message
    const message = formatClientMessage(client, topProducts, group);

    // Envoyer le message
    const response = await sendWhatsAppMessage(
      credentials.phoneId,
      credentials.accessToken,
      client.phone_number,
      message,
      topProducts[0]?.images?.[0] // Envoyer l'image du premier produit
    );

    if (response.success) {
      result.sent++;
    } else {
      result.failed++;
      result.errors.push({
        phone: client.phone_number,
        error: response.error || "Erreur inconnue",
      });
    }

    // Respecter les limites API (1 message par 100ms environ)
    await delay(100);
  }

  return result;
}

// Formater le message selon le groupe de clients
function formatClientMessage(
  client: WhatsAppClientGroup,
  products: PromoProduct[],
  group: string
): string {
  let greeting = "";

  switch (group) {
    case "loyalty":
      greeting = `Bonjour ${client.first_name}! 👋\n\nMerci d'être client fidèle d'Albasse Shopping!`;
      break;
    case "new":
      greeting = `Bienvenue chez Albasse Shopping ${client.first_name}! 🎉\n\nVous êtes nouveau? Découvrez nos meilleures offres!`;
      break;
    case "flash":
      greeting = `${client.first_name}! ⚡ Flash sale en cours!\n\nNe manquez pas nos offres limitées!`;
      break;
    default:
      greeting = `Bonjour ${client.first_name}! 👋`;
  }

  let message = greeting + "\n\n*Nos meilleures promotions :*\n\n";

  products.forEach((p, i) => {
    const hasDiscount = p.compare_at_price && p.compare_at_price > p.price;
    const discount = hasDiscount
      ? Math.round(((p.compare_at_price - p.price) / p.compare_at_price) * 100)
      : 0;

    message += `${i + 1}. *${p.name}*\n`;

    if (hasDiscount) {
      message += `   💰 ${p.price} FCFA (était ${p.compare_at_price})\n`;
      message += `   🔖 Économisez ${discount}%\n`;
    } else {
      message += `   💰 ${p.price} FCFA\n`;
    }

    if (p.is_flash_sale) {
      message += `   ⚡ FLASH SALE!\n`;
    }

    message += `   🔗 albasse.td/${p.slug}\n\n`;
  });

  message += `\n📞 Besoin d'aide? Répondez à ce message ou appelez-nous!\n`;
  message += `🛍️ Paiement à la livraison | 13 ans de confiance`;

  return message;
}
