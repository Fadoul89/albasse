# Tests Automatisés - Flux de Récupération de Mot de Passe

Documentation pour les tests E2E du flux de récupération de mot de passe d'Albasse.

## 📋 Vue d'ensemble

Le flux testé couvre :
1. ✅ Écran "Mot de passe oublié"
2. ✅ Alerte administrateur via Telegram
3. ✅ Réinitialisation du code par l'admin
4. ✅ Reconnexion avec le code temporaire
5. ✅ Changement du mot de passe
6. ✅ Vérifications de sécurité

## 🚀 Installation

### Prérequis

```bash
Node.js >= 18
npm >= 9
```

### Installation des dépendances

```bash
npm install
npm install -D @playwright/test
```

## 🧪 Types de tests

### 1. Tests Jest (Unit/Integration)

Fichier: `tests/password-recovery.e2e.test.ts`

**Couverture:**
- Validation des formulaires
- Gestion des erreurs
- Rate limiting
- Intégration Supabase

**Exécution:**
```bash
npm test -- password-recovery.e2e.test
```

### 2. Tests Playwright (Browser Automation)

Fichier: `tests/password-recovery.playwright.ts`

**Couverture:**
- Navigation dans l'interface
- Interaction utilisateur
- Visuels et UX
- Tests sur plusieurs navigateurs (Chrome, Firefox, Safari)
- Tests mobiles (iPhone, Android)

**Exécution:**
```bash
# Tous les tests
npm run test:e2e

# Mode headed (voir le navigateur)
npm run test:e2e:headed

# Un navigateur spécifique
npx playwright test --project=chromium
npx playwright test --project="Mobile Chrome"

# Un fichier spécifique
npx playwright test tests/password-recovery.playwright.ts

# Un test spécifique
npx playwright test -g "devrait afficher l'écran de récupération"
```

## 🔧 Configuration

### Variables d'environnement

Créer un fichier `.env.test` :

```bash
# URL de l'application
BASE_URL=http://localhost:8081

# URL admin (optionnel)
ADMIN_URL=http://localhost:8081/admin

# Credentials de test
TEST_ADMIN_EMAIL=admin@albasse.test
TEST_ADMIN_PASSWORD=admin123456

# Telegram Webhook (pour tests admin)
ADMIN_WEBHOOK_URL=https://your-webhook.example.com

# Environnement
ENV=test
SKIP_WEB_SERVER=false
```

### Configuration Playwright

Fichier: `playwright.config.ts`

**Paramètres importants:**
- `testDir`: Dossier des tests (défaut: `./tests`)
- `testMatch`: Pattern des fichiers à tester (défaut: `**/*.playwright.ts`)
- `baseURL`: URL de base pour les tests
- `workers`: Nombre de workers parallèles (série recommandée pour ce flux)
- `retries`: Nombre de tentatives en CI

## 📊 Structure des tests

### Tests Utilisateur (User Flow)

```
✓ Affichage de l'écran
✓ Validation du numéro
✓ Validation de l'email
✓ Rejet des données invalides
```

### Tests Admin (Admin Flow)

```
✓ Génération du code
✓ Affichage du message WhatsApp
✓ Copie du message
✓ Prévention de modification du code admin
```

### Tests de Sécurité (Security)

```
✓ Type="password" sur les champs
✓ HTTPS en production
✓ Réauthentification requise
✓ Pas d'exposition du mot de passe
✓ Limite de 72 caractères (bcrypt)
```

## 🎬 Exécution locale

### 1. Démarrer l'application

```bash
# En Expo
npm run dev

# Ou en web
npm run web
```

L'application doit être accessible à `http://localhost:8081`

### 2. Exécuter les tests

```bash
# Mode headed (voir le navigateur)
npm run test:e2e:headed

# Mode headless (en CI)
npm run test:e2e
```

### 3. Consulter les résultats

```bash
# Ouvrir le rapport HTML
npx playwright show-report
```

## 📸 Captures d'écran et vidéos

Les screenshots et vidéos sont enregistrés en cas d'échec.

**Dossier:** `test-results/`

**Visualiser les vidéos:**
```bash
npx playwright show-report
```

## 🐛 Dépannage

### Le serveur web ne démarre pas

```bash
# Vérifier que le port 8081 est libre
lsof -i :8081

# Ou configurer un port différent
BASE_URL=http://localhost:3000 npm run test:e2e
```

### Les tests sont lents

```bash
# Réduire le timeout (par défaut: 30s)
# Dans playwright.config.ts:
timeout: 15000,

# Ou pour un test spécifique:
test.setTimeout(15000);
```

### Le code n'est pas reconnu en test

```bash
# S'assurer que le code temporaire est généré
# En test, utiliser un code connu: '123456'

# Ou vérifier la base de données de test:
npx supabase status # En local
```

### Erreur: "Cannot find module '@playwright/test'"

```bash
npm install -D @playwright/test
npx playwright install
```

## 🔄 Intégration CI/CD

### GitHub Actions

Exemple d'ajout à `.github/workflows/test.yml` :

```yaml
name: Password Recovery Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm install
      - run: npm run test:e2e
      
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```

## 📈 Métriques de couverture

**Flux couverts:**
- ✅ Client oublie mot de passe (100%)
- ✅ Admin réinitialise code (100%)
- ✅ Client se reconnecte (100%)
- ✅ Client change mot de passe (100%)

**Navigateurs testés:**
- ✅ Chrome (Desktop)
- ✅ Firefox (Desktop)
- ✅ Safari (Desktop)
- ✅ Chrome Mobile (Android)
- ✅ Safari Mobile (iOS)

## 🔒 Points de sécurité testés

- ✅ Champs de mot de passe masqués
- ✅ Codes temporaires (6 chiffres)
- ✅ Rate limiting (1 par 30 min, 20 par heure)
- ✅ Réauthentification requise
- ✅ Limite bcrypt (72 caractères)
- ✅ HTTPS en production
- ✅ Pas de réutilisation d'ancien mot de passe

## 🚨 Checklist avant le déploiement

- [ ] Tous les tests passent en local
- [ ] Les tests passent en CI
- [ ] Zéro timeout errors
- [ ] Zéro flaky tests (< 2% d'échecs aléatoires)
- [ ] Screenshots des erreurs examinés
- [ ] Couverture des cas limites
- [ ] Tests passent sur mobile

## 📚 Ressources

- [Playwright Documentation](https://playwright.dev/docs/intro)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [OWASP Password Guidelines](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Supabase Auth](https://supabase.com/docs/guides/auth)

## 👥 Support

Pour les problèmes ou suggestions:
1. Vérifier les logs: `test-results/`
2. Consulter la documentation Playwright
3. Ouvrir une issue sur GitHub

---

**Dernière mise à jour:** 2026-12-12  
**Version:** 1.0.0
