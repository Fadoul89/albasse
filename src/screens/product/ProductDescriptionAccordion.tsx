import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, fonts, spacing } from '../../theme';

const PREVIEW_LENGTH = 160;

interface Props {
  description: string;
  defaultExpanded?: boolean;
}

export function ProductDescriptionAccordion({ description, defaultExpanded = false }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const lines = description.split('\n').map((l) => l.trim()).filter(Boolean);
  const isBulletList = lines.length > 1;
  const canCollapse = description.length > PREVIEW_LENGTH;

  const renderFull = () =>
    isBulletList ? (
      <View style={styles.bulletList}>
        {lines.map((line, i) => (
          <View key={i} style={styles.bulletRow}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>{line}</Text>
          </View>
        ))}
      </View>
    ) : (
      <Text style={styles.paragraph}>{description}</Text>
    );

  if (!canCollapse || expanded) {
    return (
      <View>
        {renderFull()}
        {canCollapse && (
          <Pressable onPress={() => setExpanded(false)} hitSlop={8}>
            <Text style={styles.toggle}>Voir moins</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.paragraph} numberOfLines={3}>
        {description}
      </Text>
      <Pressable onPress={() => setExpanded(true)} hitSlop={8}>
        <Text style={styles.toggle}>Voir plus</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  paragraph: { fontFamily: fonts.body, fontSize: 14, color: colors.creamMuted, lineHeight: 21 },
  bulletList: { gap: 6 },
  bulletRow: { flexDirection: 'row', gap: 8 },
  bulletDot: { color: colors.gold, fontSize: 14, lineHeight: 21 },
  bulletText: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.creamMuted, lineHeight: 21 },
  toggle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.gold,
    marginTop: spacing.sm,
  },
});
