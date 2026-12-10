import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useCartStore } from '../../store/cartStore';
import { fonts } from '../../theme';
import { productColors } from './productTheme';

export function ProductHeader() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const count = useCartStore((s) => s.count());

  const goTab = (screen: 'Home' | 'Search' | 'Cart' | 'Account') =>
    navigation.navigate('Tabs', { screen } as never);

  const handleBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else goTab('Home');
  };

  return (
    <LinearGradient
      colors={[productColors.navyTop, productColors.navyMid]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.bar}
    >
      <Pressable onPress={handleBack} hitSlop={10} style={styles.backBtn}>
        <Text style={styles.back}>←</Text>
      </Pressable>

      <Pressable style={styles.brand} onPress={() => goTab('Home')}>
        <Text style={styles.cartLogo}>🛒</Text>
        <View style={styles.brandTextWrap}>
          <Text style={styles.brandText} numberOfLines={1}>
            Albasse <Text style={styles.brandGold}>Shopping</Text>
          </Text>
          <Text style={styles.tagline} numberOfLines={1}>
            Votre boutique en ligne au Tchad
          </Text>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Pressable onPress={() => goTab('Search')} hitSlop={8}>
          <Text style={styles.icon}>🔍</Text>
        </Pressable>
        <Pressable onPress={() => goTab('Account')} hitSlop={8}>
          <Text style={styles.icon}>👤</Text>
        </Pressable>
        <Pressable onPress={() => goTab('Cart')} hitSlop={8} style={styles.cartWrap}>
          <Text style={styles.icon}>🛒</Text>
          {count > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{count}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: productColors.cardBorder,
  },
  backBtn: { paddingRight: 2 },
  back: { color: productColors.goldLight, fontSize: 24 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cartLogo: { fontSize: 22 },
  brandTextWrap: { flex: 1 },
  brandText: { fontFamily: fonts.displayBold, fontSize: 17, color: productColors.cream },
  brandGold: { color: productColors.goldLight },
  tagline: { fontFamily: fonts.body, fontSize: 9.5, color: productColors.creamMuted, marginTop: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { fontSize: 19 },
  cartWrap: { position: 'relative' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: productColors.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 10 },
});
