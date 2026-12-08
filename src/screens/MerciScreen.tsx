import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { supabase } from '../lib/supabase';
import { colors, spacing, typography } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type MerciRouteProp = RouteProp<RootStackParamList, 'Merci'>;
type MerciNavProp = NativeStackNavigationProp<RootStackParamList, 'Merci'>;

type PaymentStatus = 'loading' | 'paid' | 'pending' | 'failure' | 'no_token' | 'error';

export function MerciScreen() {
  const route = useRoute<MerciRouteProp>();
  const navigation = useNavigation<MerciNavProp>();
  const orderId = route.params?.orderId;
  const [status, setStatus] = useState<PaymentStatus>('loading');

  useEffect(() => {
    if (!orderId) {
      setStatus('error');
      return;
    }
    checkStatus(orderId);
  }, [orderId]);

  async function checkStatus(id: string) {
    try {
      const { data: order, error } = await supabase
        .from('orders')
        .select('payment_token')
        .eq('id', id)
        .maybeSingle();

      if (error || !order) {
        setStatus('error');
        return;
      }
      if (!order.payment_token) {
        setStatus('no_token');
        return;
      }

      const res = await fetch(`https://pay.moneyfusion.net/paiementNotif/${order.payment_token}`);
      if (!res.ok) {
        setStatus('error');
        return;
      }
      const json = await res.json();
      const s: string = json?.data?.statut ?? '';
      if (s === 'paid') setStatus('paid');
      else if (s === 'pending') setStatus('pending');
      else if (s === 'failure' || s === 'no paid') setStatus('failure');
      else setStatus('error');
    } catch {
      setStatus('error');
    }
  }

  const content = (() => {
    switch (status) {
      case 'loading':
        return (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.gold} />
            <Text style={styles.sub}>Vérification du paiement…</Text>
          </View>
        );
      case 'paid':
        return (
          <View style={styles.center}>
            <Text style={styles.icon}>✅</Text>
            <Text style={styles.title}>Paiement confirmé</Text>
            <Text style={styles.sub}>Votre commande a été réglée avec succès.</Text>
          </View>
        );
      case 'pending':
        return (
          <View style={styles.center}>
            <Text style={styles.icon}>⏳</Text>
            <Text style={styles.title}>En attente</Text>
            <Text style={styles.sub}>Votre paiement est en cours de traitement.</Text>
            <TouchableOpacity style={styles.btn} onPress={() => orderId && checkStatus(orderId)}>
              <Text style={styles.btnText}>Actualiser</Text>
            </TouchableOpacity>
          </View>
        );
      case 'failure':
        return (
          <View style={styles.center}>
            <Text style={styles.icon}>❌</Text>
            <Text style={styles.title}>Paiement échoué</Text>
            <Text style={styles.sub}>Le paiement n'a pas abouti. Veuillez réessayer.</Text>
          </View>
        );
      default:
        return (
          <View style={styles.center}>
            <Text style={styles.icon}>⚠️</Text>
            <Text style={styles.title}>Statut inconnu</Text>
            <Text style={styles.sub}>Impossible de récupérer le statut de votre paiement.</Text>
          </View>
        );
    }
  })();

  return (
    <View style={styles.screen}>
      {content}
      <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.navigate('Tabs')}>
        <Text style={styles.homeBtnText}>Retour à l'accueil</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  center: { alignItems: 'center', marginBottom: spacing.xl },
  icon: { fontSize: 56, marginBottom: spacing.md },
  title: { ...typography.h2, color: colors.cream, marginBottom: spacing.sm, textAlign: 'center' },
  sub: { ...typography.body, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
  btn: { marginTop: spacing.md, backgroundColor: colors.gold, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 8 },
  btnText: { color: colors.background, fontWeight: '700' },
  homeBtn: { marginTop: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 8, borderWidth: 1, borderColor: colors.gold },
  homeBtnText: { color: colors.gold, fontWeight: '600' },
});
