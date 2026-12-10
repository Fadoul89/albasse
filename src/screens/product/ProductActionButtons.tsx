import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { fonts } from '../../theme';
import { productColors, productGradients } from './productTheme';

interface Props {
  onCommander: () => void;
  whatsappNumber: string | null;
  productName: string;
  productUrl: string;
}

export function ProductActionButtons({ onCommander, whatsappNumber, productName, productUrl }: Props) {
  const openWhatsApp = () => {
    if (!whatsappNumber) return;
    const digits = whatsappNumber.replace(/[^0-9]/g, '');
    const message = `Bonjour, je suis intéressé(e) par "${productName}" sur Albasse Shopping : ${productUrl}`;
    Linking.openURL(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`);
  };

  return (
    <View style={styles.row}>
      <Pressable style={styles.btnWrap} onPress={onCommander}>
        <LinearGradient
          colors={productGradients.gold}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.goldBtn}
        >
          <Text style={styles.goldIcon}>🛒</Text>
          <Text style={styles.goldLabel}>Commander</Text>
        </LinearGradient>
      </Pressable>

      {whatsappNumber && (
        <Pressable style={[styles.btnWrap, styles.waBtn]} onPress={openWhatsApp}>
          <View style={styles.waLogo}>
            <Text style={styles.waLogoText}>✆</Text>
          </View>
          <Text style={styles.waLabel}>WhatsApp</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  btnWrap: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  goldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  goldIcon: { fontSize: 18 },
  goldLabel: { fontFamily: fonts.bodyBold, fontSize: 17, color: '#1a1205', letterSpacing: 0.3 },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: productColors.green,
    borderWidth: 1,
    borderColor: productColors.greenDark,
  },
  waLogo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waLogoText: { fontSize: 15, color: productColors.green, fontWeight: '900' },
  waLabel: { fontFamily: fonts.bodyBold, fontSize: 17, color: '#fff', letterSpacing: 0.3 },
});
