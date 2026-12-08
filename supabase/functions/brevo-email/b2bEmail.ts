// Offre « ventes en gros » (ONG / B2B) : un e-mail avec de vrais prix et stocks du site,
// envoyé à un prospect choisi par l'admin depuis Zara Marketing (bouton "Envoyer l'offre").
// Les paliers de prix viennent du patron (voir TIER_OVERRIDE) ; par défaut -10/-15/-20 %.
import { button, escapeHtml, fmt, layout, para, SITE } from "./orderEmails.ts";
import { sendBrevo, type Deps } from "./drain.ts";

const B2B_PRODUCT_SLUGS = ["gilet-multi-poches", "generic-gilet-de-securite", "soulier-john-foster", "costume", "manteau-homme-original"];

// prix des 3 paliers (10-29 / 30-99 / 100+) imposés par le patron pour un article donné,
// au lieu de la remise par défaut (-10 % / -15 % / -20 % du prix unitaire)
const TIER_OVERRIDE: Record<string, [number, number, number]> = {
  "gilet-multi-poches": [8800, 8650, 8500], // plafonné à 8 500 FCFA minimum
};

function tierPrices(slug: string, price: number): [number, number, number] {
  return TIER_OVERRIDE[slug] ?? [Math.round(price * 0.9), Math.round(price * 0.85), Math.round(price * 0.8)];
}

interface ProductRow {
  slug: string;
  name: string;
  price: number;
  stock: number;
}

function offerEmailHtml(rows: ProductRow[]): string {
  const tableRows = rows
    .map((p) => {
      const [t1, t2, t3] = tierPrices(p.slug, Number(p.price));
      const name = escapeHtml(p.name.trim());
      return `<tr><td style="padding:8px 0;border-bottom:1px solid #C0C0C0;font-size:14px">${name}<br><span style="color:#6b7280;font-size:12px">${fmt(Number(p.price))} à l'unité</span></td><td style="padding:8px 0;border-bottom:1px solid #C0C0C0;font-size:13px;text-align:right;white-space:nowrap">${fmt(t1)}</td><td style="padding:8px 0;border-bottom:1px solid #C0C0C0;font-size:13px;text-align:right;white-space:nowrap">${fmt(t2)}</td><td style="padding:8px 0;border-bottom:1px solid #C0C0C0;font-size:13px;text-align:right;white-space:nowrap">${fmt(t3)}</td></tr>`;
    })
    .join("");

  return layout(
    "Offre tarifs préférentiels — Albasse Shopping",
    `${para(
      "Madame, Monsieur,<br><br>Albasse Shopping est une boutique basée à N'Djamena (Marché Central), spécialisée dans l'équipement et l'habillement. Nous proposons des tarifs préférentiels à partir de 10 pièces sur les articles suivants — gilets, chaussures, costumes et manteaux — disponibles immédiatement en stock :"
    )}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 14px">
<tr><td style="font-size:12px;font-weight:bold;padding-bottom:6px">Article</td><td style="font-size:12px;font-weight:bold;text-align:right;padding-bottom:6px">10-29</td><td style="font-size:12px;font-weight:bold;text-align:right;padding-bottom:6px">30-99</td><td style="font-size:12px;font-weight:bold;text-align:right;padding-bottom:6px">100+</td></tr>
${tableRows}
</table>
${para("Livraison possible directement à N'Djamena. Nous restons à votre disposition pour ajuster cette offre selon vos besoins (quantités, tailles, délais).")}
${button(SITE, "Voir la boutique")}`,
    "Offre commerciale Albasse Shopping.",
    "",
    "fr",
    "Tarifs dégressifs sur gilets, chaussures, costumes et manteaux, à partir de 10 pièces."
  );
}

export async function sendB2bOffer(deps: Deps, prospectId: string): Promise<Record<string, unknown>> {
  const key = deps.env("BREVO_API_KEY");
  if (!key) return { ok: false, reason: "no_key" };

  const { data: prospect, error: pErr } = await deps.service.from("b2b_prospects").select("id,name,email").eq("id", prospectId).maybeSingle();
  if (pErr || !prospect) return { ok: false, reason: "not_found" };

  const { data: products, error: prodErr } = await deps.service.from("products").select("slug,name,price,stock").in("slug", B2B_PRODUCT_SLUGS);
  if (prodErr) return { ok: false, reason: "error" };
  const bySlug = new Map((products ?? []).map((p: ProductRow) => [p.slug, p]));
  const rows = B2B_PRODUCT_SLUGS.map((slug) => bySlug.get(slug)).filter((p): p is ProductRow => !!p);
  if (!rows.length) return { ok: false, reason: "no_products" };

  const sent = await sendBrevo(deps, key, {
    to: prospect.email,
    name: prospect.name,
    subject: "Albasse Shopping — Offre tarifs préférentiels (gilets, chaussures, costumes)",
    html: offerEmailHtml(rows),
  });
  if (!sent.ok) return { ok: false, reason: sent.status ? "brevo" : "error", status: sent.status, detail: sent.detail };

  await deps.service.from("b2b_prospects").update({ status: "contacte", last_contacted_at: new Date().toISOString() }).eq("id", prospectId);
  return { ok: true, to: prospect.email as string };
}
