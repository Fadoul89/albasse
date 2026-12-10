import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { fonts } from '../../theme';
import { productColors } from './productTheme';

interface Props {
  description: string;
  defaultExpanded?: boolean;
}

export function ProductDescriptionAccordion({ description, defaultExpanded = true }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const lines = description.split('\n').map((l) => l.trim()).filter(Boolean);
  const intro = lines.length > 1 ? lines[0] : description;
  const bullets = lines.length > 1 ? lines.slice(1) : [];

  return (
    <View style={styles.card}>
      <Pressable style={styles.header} onPress={() => setExpanded((e) => !e)}>
        <Text style={styles.headerIcon}>📄</Text>
        <Text style={styles.headerTitle}>Description</Text>
        <Text style={styles.chevron}>{expanded ? '⌃' : '⌄'}</Text>
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          <Text style={styles.intro}>{intro}</Text>
          {bullets.length > 0 && (
            <View style={styles.bulletGrid}>
              {bullets.map((line, i) => (
                <View key={i} style={styles.bulletRow}>
                  <View style={styles.check}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                  <Text style={styles.bulletText}>{line}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: productColors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: productColors.cardBorder,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  headerIcon: { fontSize: 18 },
  headerTitle: { flex: 1, fontFamily: fonts.displayBold, fontSize: 19, color: productColors.cream },
  chevron: { color: productColors.goldLight, fontSize: 20, fontFamily: fonts.bodyBold },
  body: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  intro: { fontFamily: fonts.body, fontSize: 14, color: productColors.creamMuted, lineHeight: 21 },
  bulletGrid: { gap: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: productColors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: '#1a1205', fontSize: 12, fontFamily: fonts.bodyBold },
  bulletText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, color: productColors.cream },
});
