import type { PaymentProvider, PaymentRequest, PaymentResult } from './types';

const PAYMENT_SERVER_URL = process.env.EXPO_PUBLIC_PAYMENT_SERVER_URL ?? '';

export const moneyFusionProvider: PaymentProvider = {
  async initiate(request: PaymentRequest): Promise<PaymentResult> {
    if (!PAYMENT_SERVER_URL) {
      return { success: false, reference: null, message: 'Serveur de paiement non configuré.' };
    }

    try {
      const response = await fetch(`${PAYMENT_SERVER_URL}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: request.orderId,
          total: request.amount,
          articles: request.articles ?? [{ Commande: request.amount }],
          telephone: request.phone,
          nom: request.name ?? 'Client',
        }),
      });

      const data = await response.json();

      if (!data.success || !data.paymentUrl) {
        return { success: false, reference: null, message: data.message ?? 'Réponse inattendue.' };
      }

      return { success: true, reference: data.paymentUrl, message: data.paymentUrl };
    } catch (e) {
      return { success: false, reference: null, message: e instanceof Error ? e.message : 'Erreur inattendue.' };
    }
  },
};
