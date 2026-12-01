import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { COOKIE_TEXT, onChoiceChange, readChoice, type CookieChoice } from '../lib/cookieConsent';
import { applyChoice } from '../components/CookieBanner';
import { colors, fonts, radius, spacing } from '../theme';
import { ScreenHeader } from '../components/ScreenHeader';
import { useWebPageMeta } from '../lib/webPageMeta';

export function PrivacyPolicyScreen() {
  const { settings } = useStoreSettings();
  useWebPageMeta(
    'Politique de confidentialité — Albasse Shopping',
    "Comment Albasse Shopping collecte, utilise et protège vos données personnelles sur notre boutique en ligne au Tchad."
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Politique de confidentialité" showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.shopName}>🏪 {settings.shop_name}</Text>
        <Text style={styles.updated}>Dernière mise à jour : Novembre 2026</Text>

        <Section title="1. Données que nous collectons">
          <Text style={styles.p}>
            Lors de la création d'un compte et de l'utilisation de la boutique, nous collectons : votre nom, votre genre
            (homme ou femme), votre date de naissance, votre situation (célibataire ou marié), numéro de téléphone, profession, adresse e-mail, ville et adresse de livraison. Lors d'une commande, nous
            collectons également les détails de livraison et de paiement nécessaires à son traitement.
          </Text>
          <Text style={styles.p}>
            Nous mesurons aussi votre navigation sur le site (pages consultées, produits vus, temps passé) à des
            fins statistiques internes, afin d'améliorer l'expérience d'achat.
          </Text>
          <Text style={styles.p}>
            Pour que notre assistante Zara puisse vous conseiller, nous retenons aussi les articles que vous regardez :
            le nombre de fois où vous ouvrez une fiche, le temps pendant lequel vous la consultez réellement (un onglet
            laissé ouvert ou un téléphone en veille ne compte pas), les couleurs, tailles et photos que vous touchez,
            les articles dont vous commencez la commande, les catégories ouvertes et vos recherches. Ces informations sont
            liées à un identifiant anonyme de votre appareil (ou à votre compte si vous êtes connecté), jamais à votre
            nom, et servent seulement à vous proposer des articles disponibles qui peuvent vous plaire et à améliorer la
            boutique. Elles sont conservées 90 jours, puis effacées.
          </Text>
          <Text style={styles.p}>
            Si vous demandez à Zara que l'équipe vous écrive sur WhatsApp, votre prénom, votre numéro WhatsApp et les
            articles dont vous parliez sont transmis à l'équipe, seulement après votre accord dans la conversation, et
            uniquement pour vous répondre.
          </Text>
          <Text style={styles.p}>
            Si vous invitez des amis avec votre lien, ou si vous créez votre compte avec le lien d'un ami, nous retenons
            qui a invité qui et si l'ami a ouvert l'application installée. Celui qui invite voit seulement le prénom de
            ses amis et s'ils ont installé l'application ; notre équipe voit leur nom et leur numéro, uniquement pour
            vérifier le parfum gagné.
          </Text>
          <Text style={styles.p}>
            Si vous dites à Zara ce que vous aimez (un style élégant, moderne, sportif ou un petit prix) ou votre métier, elle s'en souvient seulement
            pendant votre visite, dans votre navigateur, pour mieux vous conseiller. Cela ne change jamais les prix, et ne sert pas à deviner votre budget.
          </Text>
          <Text style={styles.p}>
            Pour toute question, ou pour demander l'effacement de ces informations, contactez-nous à l'adresse indiquée
            plus bas. Si votre navigateur envoie le signal « Ne pas me suivre », nous le respectons.
          </Text>
        </Section>

        <Section title="2. Utilisation des données">
          <Text style={styles.p}>
            Vos données servent uniquement à : traiter vos commandes et livraisons, vous contacter au sujet de votre
            compte ou de vos achats, et — si vous y avez consenti — vous informer des nouveaux produits et
            promotions. Elles ne sont jamais vendues à des tiers.
          </Text>
        </Section>

        <Section title="3. Partage des données">
          <Text style={styles.p}>
            Vos informations de livraison sont partagées uniquement avec nos agences de transport partenaires,
            strictement pour l'acheminement de votre commande.
          </Text>
        </Section>

        <Section title="4. Notifications">
          <Text style={styles.p}>
            Vous pouvez à tout moment activer ou désactiver les notifications commerciales (nouveaux produits,
            promotions, ventes flash) dans Mon compte → Réglages des notifications.
          </Text>
        </Section>

        <CookiesSection />

        <Section title="6. Sécurité">
          <Text style={styles.p}>
            Vos données sont hébergées de façon sécurisée (base de données chiffrée, accès protégé par mot de
            passe). Seule l'administration d'ALBASSE SHOPPING y a accès.
          </Text>
        </Section>

        <Section title="7. Vos droits">
          <Text style={styles.p}>
            Vous pouvez demander la consultation, la correction ou la suppression de vos données à tout moment en
            nous contactant à l'adresse ci-dessous.
          </Text>
        </Section>

        <Section title="8. Contact">
          <Text style={styles.p}>{settings.email ?? 'contact@albasseshopping.com'}</Text>
        </Section>
      </ScrollView>
    </View>
  );
}

// 5. Cookies : ce qui est mesuré, et le bouton pour changer d'avis (le choix du bandeau)
function CookiesSection() {
  const [choice, setChoice] = useState<CookieChoice | null>(() => readChoice());
  useEffect(() => {
    setChoice(readChoice());
    return onChoiceChange(setChoice);
  }, []);
  const isWeb = Platform.OS === 'web';
  const status = choice === 'accepted' ? COOKIE_TEXT.settingsAccepted : choice === 'refused' ? COOKIE_TEXT.settingsRefused : COOKIE_TEXT.settingsNone;
  return (
    <Section title="5. Cookies et mesure publicitaire">
      <Text style={styles.p}>
        Le site garde dans votre appareil ce qui est nécessaire pour fonctionner : votre connexion, vos favoris, votre langue et vos choix. Cela ne demande pas d'accord.
      </Text>
      <Text style={styles.p}>
        Pour mesurer l'effet de nos publicités, nous utilisons le pixel de TikTok, seulement si vous l'acceptez. Il informe TikTok des pages et des articles consultés et
        des commandes passées, et dépose des cookies. Si vous refusez, ou tant que vous n'avez pas choisi, rien n'est envoyé à TikTok.
      </Text>
      {isWeb && (
        <View testID="privacy-cookie-choice">
          <Text style={styles.status}>{status}</Text>
          <Pressable
            onPress={() => applyChoice(choice === 'accepted' ? 'refused' : 'accepted')}
            style={styles.cookieBtn}
            accessibilityRole="button"
            testID="privacy-cookie-change"
          >
            <Text style={styles.cookieBtnText}>
              {choice === 'accepted' ? COOKIE_TEXT.refuse : COOKIE_TEXT.accept}
              {choice === null ? '' : ` · ${COOKIE_TEXT.settingsChange}`}
            </Text>
          </Pressable>
        </View>
      )}
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 60 },
  shopName: { color: colors.goldLight, fontFamily: fonts.display, fontSize: 20, textAlign: 'center', marginBottom: 4 },
  updated: { color: colors.creamFaint, fontFamily: fonts.body, fontSize: 11, textAlign: 'center', marginBottom: spacing.lg },
  section: {
    backgroundColor: colors.panel,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: { color: colors.gold, fontFamily: fonts.bodySemiBold, fontSize: 14, marginBottom: 8 },
  p: { color: colors.creamMuted, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginBottom: 6 },
  status: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13, marginTop: 4, marginBottom: 8 },
  cookieBtn: { minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.goldLight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  cookieBtnText: { color: colors.goldLight, fontFamily: fonts.bodySemiBold, fontSize: 13 },
});
