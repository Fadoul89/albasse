import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts, radius, spacing } from '../../theme';

interface Props {
  yearsExperience?: number;
}

export function ProductTrustBadges({ yearsExperience = 13 }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.badge}>
        <Text style={styles.badgeIcon}>✅</Text>
        <Text style={styles.badgeText}>Vendeur vérifié</Text>
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeIcon}>🛡️</Text>
        <Text style={styles.badgeText}>{yearsExperience} ans d'expérience</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeIcon: { fontSize: 13 },
  badgeText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.goldLight },
});
