import React from 'react';
import { Pressable, Text, StyleSheet, Linking, ViewStyle } from 'react-native';
import { fonts, radius } from '../../theme';

const WHATSAPP_GREEN = '#25d366';
const WHATSAPP_GREEN_DARK = '#1fa855';

interface Props {
  phoneNumber: string | null;
  productName: string;
  productUrl: string;
  style?: ViewStyle;
}

export function ProductWhatsAppButton({ phoneNumber, productName, productUrl, style }: Props) {
  if (!phoneNumber) return null;

  const digits = phoneNumber.replace(/[^0-9]/g, '');
  const message = `Bonjour, je suis intéressé(e) par "${productName}" sur Albasse Shopping : ${productUrl}`;
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  return (
    <Pressable style={[styles.button, style]} onPress={() => Linking.openURL(url)}>
      <Text style={styles.icon}>💬</Text>
      <Text style={styles.label}>Commander sur WhatsApp</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: WHATSAPP_GREEN,
    borderRadius: radius.pill,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: WHATSAPP_GREEN_DARK,
  },
  icon: { fontSize: 18 },
  label: { fontFamily: fonts.bodyBold, fontSize: 15, color: '#ffffff', letterSpacing: 0.3 },
});
