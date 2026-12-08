import { supabase } from '../supabase';
import type { PaymentProvider, PaymentRequest, PaymentResult } from './types';

export const moneyFusionProvider: PaymentProvider = {
  async initiate(request: PaymentRequest): Promise<PaymentResult> {
    try {
      const { data, error } = await supabase.functions.invoke('initiate-moneyfusion-payment', {
        body: {
          orderId: request.orderId,
          amount: request.amount,
          phone: request.phone,
        },
      });

      if (error) {
        return { success: false, reference: null, message: error.message ?? 'Erreur lors de l\'initialisation du paiement.' };
      }

      if (!data?.paymentUrl) {
        return { success: false, reference: null, message: data?.message ?? 'Réponse inattendue du serveur de paiement.' };
      }

      return { success: true, reference: data.paymentUrl, message: data.paymentUrl };
    } catch (e) {
      return { success: false, reference: null, message: e instanceof Error ? e.message : 'Erreur inattendue.' };
    }
  },
};
