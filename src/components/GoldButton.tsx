import React, { useState } from 'react';
import { Platform, Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radius } from '../theme';

interface Props {
  label: string;
  onPress: () => void;
  variant?: 'gold' | 'outline' | 'red' | 'blue';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  testID?: string;
  // Effet « bouton magnétique » (web seulement, variante gold seulement) : le bouton suit légèrement
  // le curseur au survol et s'illumine, pour le bouton "Commander" de la fiche produit.
  magnetic?: boolean;
}

const MAGNETIC_RANGE = 10; // décalage maximum du bouton, en pixels

export function GoldButton({ label, onPress, variant = 'gold', disabled, loading, style, testID, magnetic }: Props) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const isMagnetic = magnetic && variant === 'gold' && Platform.OS === 'web' && !disabled && !loading;

  const magneticHandlers: any = isMagnetic
    ? {
        onMouseEnter: () => setHovered(true),
        onMouseMove: (e: any) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = e.clientX - (rect.left + rect.width / 2);
          const relY = e.clientY - (rect.top + rect.height / 2);
          setOffset({
            x: Math.max(-MAGNETIC_RANGE, Math.min(MAGNETIC_RANGE, relX * 0.3)),
            y: Math.max(-MAGNETIC_RANGE, Math.min(MAGNETIC_RANGE, relY * 0.3)),
          });
        },
        onMouseLeave: () => {
          setHovered(false);
          setOffset({ x: 0, y: 0 });
        },
      }
    : {};

  const magneticStyle: any = isMagnetic
    ? {
        overflow: 'visible',
        transform: [{ translateX: offset.x }, { translateY: offset.y }, { scale: hovered ? 1.04 : 1 }],
        transitionProperty: 'transform, box-shadow',
        transitionDuration: '150ms',
        transitionTimingFunction: 'ease-out',
        boxShadow: hovered ? `0 0 26px ${colors.goldLight}, 0 0 10px ${colors.gold}` : 'none',
      }
    : null;

  if (variant === 'gold') {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={disabled || loading}
        style={[styles.wrapper, style, magneticStyle]}
        {...magneticHandlers}
      >
        <LinearGradient
          colors={disabled ? ['#5a5138', '#6b6247'] : [colors.gold, colors.goldLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.gradient, isMagnetic && { borderRadius: radius.pill }]}
        >
          {loading ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={styles.goldText}>{label}</Text>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  if (variant === 'red') {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={disabled || loading}
        style={[styles.wrapper, styles.redButton, disabled && { opacity: 0.5 }, style]}
      >
        {loading ? <ActivityIndicator color={colors.cream} /> : <Text style={styles.redText}>{label}</Text>}
      </Pressable>
    );
  }

  if (variant === 'blue') {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={disabled || loading}
        style={[styles.wrapper, styles.blueButton, disabled && { opacity: 0.5 }, style]}
      >
        {loading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.blueText}>{label}</Text>}
      </Pressable>
    );
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.wrapper, styles.outlineButton, disabled && { opacity: 0.5 }, style]}
    >
      {loading ? <ActivityIndicator color={colors.gold} /> : <Text style={styles.outlineText}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  gradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.background,
    letterSpacing: 0.5,
  },
  redButton: {
    backgroundColor: colors.red,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  blueButton: {
    backgroundColor: '#4285F4',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blueText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  outlineButton: {
    borderWidth: 1.5,
    borderColor: colors.gold,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.gold,
    letterSpacing: 0.5,
  },
});
