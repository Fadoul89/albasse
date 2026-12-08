require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(express.json());
app.use(cors());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
);

// POST /pay
// Corps : { orderId, total, articles, telephone, nom }
// Renvoie : { success, paymentUrl } ou { success: false, message }
app.post('/pay', async (req, res) => {
  const { orderId, total, articles, telephone, nom } = req.body;

  if (!orderId || !total || !telephone || !nom) {
    return res.status(400).json({ success: false, message: 'Champs requis manquants.' });
  }

  const returnUrl = `https://albasseshopping.com/merci?orderId=${encodeURIComponent(orderId)}`;
  const webhookUrl = `${process.env.VPS_URL}/webhook`;

  // articles doit être un tableau d'objets MoneyFusion : [{ "Produit": prix }]
  const articlePayload = Array.isArray(articles) && articles.length > 0
    ? articles
    : [{ 'Commande': total }];

  let mfResponse;
  try {
    const response = await fetch(process.env.MONEYFUSION_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        totalPrice: total,
        article: articlePayload,
        numeroSend: telephone,
        nomclient: nom,
        personal_Info: [{ orderId }],
        return_url: returnUrl,
        webhook_url: webhookUrl,
      }),
    });

    mfResponse = await response.json();
  } catch (err) {
    console.error('Erreur appel MoneyFusion:', err);
    return res.status(502).json({ success: false, message: 'Impossible de contacter MoneyFusion.' });
  }

  if (!mfResponse.statut || !mfResponse.token) {
    console.error('Réponse MoneyFusion invalide:', mfResponse);
    return res.status(502).json({ success: false, message: mfResponse.message || 'Réponse inattendue de MoneyFusion.' });
  }

  // Enregistrer le token dans la commande Supabase
  const { error: dbError } = await supabase
    .from('orders')
    .update({ payment_token: mfResponse.token })
    .eq('id', orderId);

  if (dbError) {
    console.error('Erreur Supabase update token:', dbError);
    // On continue quand même — le webhook pourra identifier la commande via personal_Info
  }

  return res.json({ success: true, paymentUrl: mfResponse.url });
});

// POST /webhook
// Reçoit les notifications MoneyFusion
app.post('/webhook', async (req, res) => {
  const payload = req.body;
  const { event, tokenPay, personal_Info } = payload;

  if (!tokenPay) {
    return res.status(400).json({ received: false, message: 'tokenPay manquant.' });
  }

  // Trouver la commande par payment_token
  let orderId = null;
  const { data: orderByToken } = await supabase
    .from('orders')
    .select('id, status')
    .eq('payment_token', tokenPay)
    .maybeSingle();

  if (orderByToken) {
    orderId = orderByToken.id;
  } else if (Array.isArray(personal_Info) && personal_Info.length > 0 && personal_Info[0].orderId) {
    // Fallback : orderId passé dans personal_Info
    orderId = personal_Info[0].orderId;
  }

  if (!orderId) {
    console.warn('Webhook: commande introuvable pour tokenPay', tokenPay);
    return res.json({ received: true });
  }

  // Lire le statut actuel pour éviter les doublons
  const { data: currentOrder } = await supabase
    .from('orders')
    .select('status')
    .eq('id', orderId)
    .maybeSingle();

  let newStatus = null;
  if (event === 'payin.session.completed') {
    newStatus = 'payée';
  } else if (event === 'payin.session.cancelled') {
    newStatus = 'annulée';
  }
  // payin.session.pending : on ne change pas le statut

  if (newStatus && currentOrder?.status !== newStatus) {
    const { error: dbError } = await supabase
      .from('orders')
      .update({ status: newStatus, payment_token: tokenPay })
      .eq('id', orderId);

    if (dbError) {
      console.error('Webhook: erreur mise à jour commande:', dbError);
    } else {
      console.log(`Commande ${orderId} → ${newStatus} (tokenPay: ${tokenPay})`);
    }
  }

  return res.json({ received: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur paiement démarré sur le port ${PORT}`);
});
