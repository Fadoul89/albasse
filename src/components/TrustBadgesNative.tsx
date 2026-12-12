import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts, spacing, radius } from '../theme';

export function TrustBadges() {
  return (
    <View style={styles.container}>
      {/* Row 1: 3 main badges */}
      <View style={styles.row}>
        <View style={styles.badge}>
          <Text style={styles.icon}>🔒</Text>
          <Text style={styles.title}>Paiement Sécurisé</Text>
          <Text style={styles.subtitle}>Chiffrement SSL 256-bit</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.icon}>✅</Text>
          <Text style={styles.title}>Vendeur Vérifié</Text>
          <Text style={styles.subtitle}>Certifié depuis 2024</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.icon}>🚚</Text>
          <Text style={styles.title}>Livraison Rapide</Text>
          <Text style={styles.subtitle}>24-48h N'Djamena</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Row 2: Trust signals */}
      <View style={styles.row}>
        <View style={styles.signal}>
          <Text style={styles.signalValue}>100%</Text>
          <Text style={styles.signalLabel}>Authentique</Text>
        </View>
        <View style={styles.signal}>
          <Text style={styles.signalValue}>24/7</Text>
          <Text style={styles.signalLabel}>Support</Text>
        </View>
        <View style={styles.signal}>
          <Text style={styles.signalValue}>30j</Text>
          <Text style={styles.signalLabel}>Retour Gratuit</Text>
        </View>
        <View style={styles.signal}>
          <Text style={styles.signalValue}>+10K</Text>
          <Text style={styles.signalLabel}>Produits</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0f4ff',
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.md,
    marginVertical: spacing.lg,
    borderWidth: 1,
    borderColor: '#c5d9ff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  badge: {
    flex: 1,
    alignItems: 'center',
  },
  icon: {
    fontSize: 32,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 14,
    fontFamily: fonts.bold,
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: colors.textAlt,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#c5d9ff',
    marginVertical: spacing.md,
  },
  signal: {
    flex: 1,
    alignItems: 'center',
  },
  signalValue: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  signalLabel: {
    fontSize: 11,
    color: colors.textAlt,
    textAlign: 'center',
  },
});
