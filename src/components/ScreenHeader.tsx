import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { HomeIcon } from './HomeIcon';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, fonts } from '../theme';

interface Props {
  title: string;
  showBack?: boolean;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, showBack, right }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleBack = () => {
    // Apres une redirection (ex: retour a la page demandee post-connexion),
    // l'historique peut etre vide : dans ce cas on revient a l'accueil au
    // lieu de laisser le bouton "retour" ne rien faire.
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Tabs', { screen: 'Home' } as never);
    }
  };

  return (
    <View style={styles.header}>
      <View style={[styles.side, styles.sideStart]}>
        {showBack && (
          <>
            <Pressable onPress={handleBack} hitSlop={12}>
              <Text style={styles.back}>←</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Home' } as never)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Accueil" testID="header-home">
              <HomeIcon size={34} />
            </Pressable>
          </>
        )}
      </View>
      {/* seul titre <h1> de la page (web) : accessibilityRole="header" sans niveau devient un vrai <h1> (react-native-web) */}
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.side, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  // ← + l'icône d'accueil (34 px) tiennent dans 84 px sans toucher le titre (avant : 76 px, l'icône débordait sur un titre long)
  side: { width: 84 },
  sideStart: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { color: colors.gold, fontSize: 28 },
  title: {
    flex: 1,
    color: colors.cream,
    fontFamily: fonts.display,
    fontSize: 18,
    textAlign: 'center',
  },
});
