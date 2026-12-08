import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';
import { GoldButton } from '../components/GoldButton';
import { supabase } from '../lib/supabase';

interface Props {
  route: RouteProp<RootStackParamList, 'PaymentRetour'>;
}

type Status = 'loading' | 'success' | 'failed' | 'unknown';

export function PaymentRetourScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { token, statut, order_id } = route.params ?? {};

  const [status, setStatus] = useState<Status>('loading');
  const [orderId, setOrderId] = useState<string | null>(order_id ?? null);

  useEffect(() => {
    async function handleCallback() {
      // Pas de token => échec certain
      if (!token) {
        setStatus('failed');
        return;
      }

      // MoneyFusion peut renvoyer "paid", "success", "1" ou laisser vide
      const paid = !statut || statut === 'paid' || statut === 'success' || statut === '1';

      if (!paid) {
        setStatus('failed');
        return;
      }

      // Récupérer la commande associée au token MoneyFusion
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('id, status')
          .eq('payment_token', token)
          .maybeSingle();

        if (!error && data) {
          setOrderId(data.id);
          if (data.status !== 'paid' && data.status !== 'processing' && data.status !== 'shipped' && data.status !== 'delivered') {
            await supabase
              .from('orders')
              .update({ status: 'paid', payment_token: token })
              .eq('id', data.id);
          }
          setStatus('success');
          return;
        }
      } catch {
        // si la colonne n'existe pas encore, on affiche quand même succès
      }

      setStatus('success');
    }

    handleCallback();
  }, [token, statut, order_id]);

  const goHome = () =>
    navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });

  const goOrders = () =>
    navigation.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'Orders' } as never }] });

  if (status === 'loading') {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={colors.gold} size="large" />
        <Text style={styles.loadingText}>Vérification du paiement…</Text>
      </View>
    );
  }

  if (status === 'success') {
    return (
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.icon}>✅</Text>
          <Text style={styles.title}>Paiement confirmé !</Text>
          <Text style={styles.subtitle}>
            Votre paiement MoneyFusion a bien été reçu.
            {orderId ? `\nCommande : #${orderId.slice(0, 8)}` : ''}
          </Text>
          <Text style={styles.note}>
            Vous recevrez un message de confirmation. Notre équipe prépare votre commande.
          </Text>
          <GoldButton
            label="Voir mes commandes"
            variant="gold"
            onPress={goOrders}
            style={{ marginTop: spacing.xl, width: '100%' }}
          />
          <GoldButton
            label="Continuer mes achats"
            variant="outline"
            onPress={goHome}
            style={{ marginTop: spacing.sm, width: '100%' }}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.icon}>❌</Text>
        <Text style={styles.titleError}>Paiement non complété</Text>
        <Text style={styles.subtitle}>
          Le paiement n'a pas pu être finalisé. Aucun montant n'a été prélevé.
        </Text>
        <Text style={styles.note}>
          Vous pouvez recommencer la commande ou choisir un autre mode de paiement.
        </Text>
        <GoldButton
          label="Réessayer"
          variant="gold"
          onPress={() =>
            navigation.reset({ index: 0, routes: [{ name: 'Checkout' }] })
          }
          style={{ marginTop: spacing.xl, width: '100%' }}
        />
        <GoldButton
          label="Retour à l'accueil"
          variant="outline"
          onPress={goHome}
          style={{ marginTop: spacing.sm, width: '100%' }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, paddingTop: spacing.xxl },
  loadingText: { color: colors.creamMuted, fontFamily: fonts.body, fontSize: 14, marginTop: spacing.md },
  icon: { fontSize: 56, marginBottom: spacing.md },
  title: {
    color: colors.goldLight,
    fontFamily: fonts.display,
    fontSize: 22,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  titleError: {
    color: colors.error ?? '#e57373',
    fontFamily: fonts.display,
    fontSize: 22,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: colors.creamFaint,
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  note: {
    backgroundColor: colors.panel,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.cream,
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    width: '100%',
  },
});
