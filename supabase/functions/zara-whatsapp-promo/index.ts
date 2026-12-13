// Fonction « zara-whatsapp-promo » : WhatsApp aux clients par groupes, promotions et bonnes affaires.
//
// Appelée par la base avec le secret partagé dans l'en-tête « x-cron-secret ».
// Authentification : même secret que brevo-email et zara-report-poster (coffre-fort Supabase).
//
// Actions :
//   POST { "action": "send", "group": "loyalty" }  : envoie promo aux clients du groupe choisi
//   POST { "action": "send", "group": "new" }      : clients nouveaux
//   POST { "action": "send", "group": "flash" }    : clients intéressés par flash sales
//   POST { "action": "report", "dry": true }       : rapport d'envois (optionnel)
//
// Données sensibles (jamais en clair) :
// - WHATSAPP_PHONE_ID : ID du numéro WhatsApp
// - WHATSAPP_BUSINESS_ACCOUNT_ID : ID du compte Business
// - WHATSAPP_ACCESS_TOKEN : Token d'accès (stocker dans le coffre-fort)

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendPromotions, type WhatsAppClientGroup } from "./send.ts";
import { formatPromoMessage } from "./message.ts";

const service = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

// Récupérer les identifiants WhatsApp du coffre-fort
async function getWhatsAppCredentials() {
  const phoneId = Deno.env.get("WHATSAPP_PHONE_ID");
  const businessAccountId = Deno.env.get("WHATSAPP_BUSINESS_ACCOUNT_ID");
  const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN");

  if (!phoneId || !businessAccountId || !accessToken) {
    throw new Error("Identifiants WhatsApp manquants");
  }

  return { phoneId, businessAccountId, accessToken };
}

// Charger les produits en promotion
async function loadPromoProducts() {
  const { data, error } = await service
    .from("products")
    .select(
      "id,name,slug,price,compare_at_price,images,is_flash_sale,flash_sale_ends_at"
    )
    .eq("is_active", true)
    .gt("stock", 0)
    .or("is_flash_sale.eq.true,compare_at_price.gt.price")
    .order("updated_at", { ascending: false })
    .limit(10);

  if (error) throw new Error(`Produits : ${error.message}`);
  return data || [];
}

// Charger les clients du groupe spécifié
async function loadClientGroup(group: string): Promise<WhatsAppClientGroup[]> {
  let query = service
    .from("zara_whatsapp_clients")
    .select("phone_number,first_name,client_group,subscription_status")
    .eq("subscription_status", "active");

  if (group && group !== "all") {
    query = query.eq("client_group", group);
  }

  const { data, error } = await query;

  if (error) throw new Error(`Clients groupe '${group}' : ${error.message}`);
  return (data || []) as WhatsAppClientGroup[];
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== "POST") {
      return json({ error: "Méthode non autorisée" }, 405);
    }

    // Vérifier le secret partagé
    const given = req.headers.get("x-cron-secret") ?? "";
    const { data: secret, error: secretError } = await service.rpc(
      "email_cron_secret"
    );

    if (
      secretError ||
      !given ||
      typeof secret !== "string" ||
      !safeEqual(given, secret)
    ) {
      return json({ error: "Non autorisé" }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    const group = body?.group || "loyalty";

    if (!["send", "report"].includes(action)) {
      return json({ error: "Action inconnue" }, 400);
    }

    // Récupérer les identifiants WhatsApp
    const creds = await getWhatsAppCredentials();

    if (action === "send") {
      const products = await loadPromoProducts();
      const clients = await loadClientGroup(group);

      if (products.length === 0) {
        return json(
          { status: "ok", message: "Aucun produit en promotion" },
          200
        );
      }

      if (clients.length === 0) {
        return json({ status: "ok", message: `Aucun client dans le groupe '${group}'` }, 200);
      }

      const result = await sendPromotions({
        credentials: creds,
        clients,
        products,
        group,
      });

      return json({
        status: "ok",
        sent: result.sent,
        failed: result.failed,
        total: result.total,
        group,
      });
    }

    if (action === "report") {
      const { data: reportData, error: reportError } = await service.rpc(
        "zara_whatsapp_report"
      );

      if (reportError) {
        return json({ error: `Rapport : ${reportError.message}` }, 500);
      }

      return json({
        status: "ok",
        report: reportData || {},
      });
    }
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Erreur interne";
    console.error(`zara-whatsapp-promo : ${msg}`);
    return json({ error: msg }, 500);
  }
});
