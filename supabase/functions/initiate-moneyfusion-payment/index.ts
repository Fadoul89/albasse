import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { orderId, amount, phone } = await req.json();

    if (!orderId || !amount || !phone) {
      return new Response(JSON.stringify({ error: 'orderId, amount et phone sont requis.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const merchantToken = Deno.env.get('MONEYFUSION_TOKEN')!;

    if (!merchantToken) {
      return new Response(JSON.stringify({ error: 'Token MoneyFusion non configuré.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Récupérer les infos de la commande
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, shipping_name, shipping_phone, total')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return new Response(JSON.stringify({ error: 'Commande introuvable.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const returnUrl = 'https://www.albasseshopping.com/paiement/retour';

    // Appel à l'API MoneyFusion
    const payload = {
      token: merchantToken,
      numeroSend: phone,
      nomclient: order.shipping_name,
      numéroclient: phone,
      montant: String(Math.round(amount)),
      return_url: returnUrl,
      orderId,
    };

    const mfResponse = await fetch('https://www.pay.moneyfusion.net/pay/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!mfResponse.ok) {
      const errText = await mfResponse.text();
      console.error('MoneyFusion HTTP error:', mfResponse.status, errText);
      return new Response(JSON.stringify({ error: `Erreur MoneyFusion: ${mfResponse.status}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const mfData = await mfResponse.json();
    console.log('MoneyFusion response:', JSON.stringify(mfData));

    if (!mfData.statut || !mfData.token) {
      return new Response(JSON.stringify({ error: mfData.message ?? 'Réponse MoneyFusion invalide.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Sauvegarder le token de paiement sur la commande
    await supabase
      .from('orders')
      .update({ payment_token: mfData.token })
      .eq('id', orderId);

    const paymentUrl = mfData.url ?? `https://www.pay.moneyfusion.net/pay/${mfData.token}`;

    return new Response(JSON.stringify({ paymentUrl, token: mfData.token }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Exception:', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Erreur inattendue.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
