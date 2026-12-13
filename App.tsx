import React, { useCallback, useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { colors, fonts } from './src/theme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import { Toast } from './src/components/Toast';
import { initAnalyticsSession } from './src/lib/analytics';
import { CookieBanner, startPixelIfAccepted } from './src/components/CookieBanner';
import { initGoogleTranslate } from './src/lib/googleTranslate';
import { initVoiceoverAutoplay } from './src/lib/voiceoverPlayer';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const initAuth = useAuthStore((s) => s.init);
  const authLoading = useAuthStore((s) => s.isLoading);

  const profile = useAuthStore((s) => s.profile);

  useEffect(() => {
    initAuth();
  }, []);

  useEffect(() => {
    if (!authLoading) {
      initAnalyticsSession(profile?.id ?? null);
    }
  }, [authLoading]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.title = 'Albasse Shopping';
      startPixelIfAccepted(); // le pixel TikTok seulement si le visiteur a déjà accepté les cookies (bandeau)
      initGoogleTranslate();
      initVoiceoverAutoplay();
    }
  }, []);

  const onLayoutReady = useCallback(async () => {
    if (!authLoading) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [authLoading]);

  useEffect(() => {
    onLayoutReady();
  }, [onLayoutReady]);

  if (authLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.gold} size="large" />
        <Text style={styles.loadingText}>ALBASSE SHOPPING</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View style={styles.app}>
          <RootNavigator />
          <Toast />
          <CookieBanner />
          <StatusBar style="light" />
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.goldLight,
    marginTop: 16,
    letterSpacing: 3,
    fontSize: 13,
  },
});
