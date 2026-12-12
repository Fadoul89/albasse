/**
 * Tests Playwright pour l'automatisation du flux de récupération de mot de passe
 *
 * Installation: npm install -D @playwright/test
 * Exécution: npx playwright test tests/password-recovery.playwright.ts
 */

import { test, expect, Page } from '@playwright/test';

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:8081'; // Expo Metro ou web
const ADMIN_URL = process.env.ADMIN_URL || `${BASE_URL}/admin`;

// Données de test
const TEST_USER = {
  phone: '+235661234567',
  email: 'test@albasse.test',
  firstName: 'Test',
  lastName: 'Client',
};

const TEST_ADMIN = {
  email: 'admin@albasse.test',
  password: process.env.TEST_ADMIN_PASSWORD || 'admin123456',
};

// Helpers
async function navigateToPasswordRecovery(page: Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.click('a:has-text("Mot de passe oublié?")');
  await expect(page).toHaveURL(/password.*forgot|forgot.*password/i);
}

async function loginAsAdmin(page: Page) {
  await page.goto(`${ADMIN_URL}/login`);
  await page.fill('input[type="email"]', TEST_ADMIN.email);
  await page.fill('input[type="password"]', TEST_ADMIN.password);
  await page.click('button:has-text("Se connecter")');
  await page.waitForURL(`${ADMIN_URL}/dashboard`);
}

async function findAndResetClientPassword(page: Page, identifier: string) {
  await page.goto(`${ADMIN_URL}/clients`);
  await page.fill('input[placeholder="Chercher"]', identifier);
  await page.click(`button:has-text("${identifier}")`);

  // Cliquer sur "Nouveau code"
  await page.click('button:has-text("Nouveau code")');

  // Attendre la génération
  await page.waitForSelector('.code-generated');

  // Récupérer le code
  const code = await page.textContent('.code-value');
  return code;
}

// Tests
test.describe('Password Recovery - User Flow', () => {

  test('devrait afficher l\'écran de récupération', async ({ page }) => {
    await navigateToPasswordRecovery(page);

    // Vérifier les éléments présents
    await expect(page.locator('text="Mot de passe oublié"')).toBeVisible();
    await expect(page.locator('input[placeholder*="numéro"]')).toBeVisible();
    await expect(page.locator('button:has-text("Envoyer")')).toBeVisible();
  });

  test('devrait rejeter un numéro invalide', async ({ page }) => {
    await navigateToPasswordRecovery(page);

    // Entrer un numéro invalide
    await page.fill('input[placeholder*="numéro"]', '123');
    await page.click('button:has-text("Envoyer")');

    // Vérifier le message d'erreur
    await expect(page.locator('text="Numéro invalide"')).toBeVisible();
  });

  test('devrait accepter un numéro valide', async ({ page }) => {
    await navigateToPasswordRecovery(page);

    // Entrer un numéro valide
    await page.fill('input[placeholder*="numéro"]', TEST_USER.phone);
    await page.click('button:has-text("Envoyer")');

    // Vérifier le message de confirmation
    await expect(page.locator('text="Vérifiez votre WhatsApp"')).toBeVisible();
  });

  test('devrait accepter un email valide', async ({ page }) => {
    await navigateToPasswordRecovery(page);

    // Changer le mode (s'il y a un toggle)
    await page.click('button:has-text("Utiliser mon e-mail")', { timeout: 2000 }).catch(() => {});

    // Entrer un email valide
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.click('button:has-text("Envoyer")');

    // Vérifier le message de confirmation
    await expect(page.locator('text="Vérifiez votre e-mail"')).toBeVisible();
  });
});

test.describe('Password Recovery - Admin Flow', () => {

  test('admin devrait pouvoir générer un nouveau code', async ({ page }) => {
    await loginAsAdmin(page);
    const code = await findAndResetClientPassword(page, TEST_USER.phone);

    expect(code).toMatch(/^\d{6}$/); // 6 chiffres
  });

  test('admin devrait voir un message prêt pour WhatsApp', async ({ page }) => {
    await loginAsAdmin(page);
    await findAndResetClientPassword(page, TEST_USER.phone);

    // Vérifier le message WhatsApp
    const whatsappMessage = await page.textContent('.whatsapp-message');
    expect(whatsappMessage).toContain('Bonjour');
    expect(whatsappMessage).toContain('code');
    expect(whatsappMessage).toContain('https://www.albasseshopping.com');
  });

  test('admin devrait pouvoir copier le message', async ({ page }) => {
    await loginAsAdmin(page);
    await findAndResetClientPassword(page, TEST_USER.phone);

    // Cliquer sur "Copier pour WhatsApp"
    await page.click('button:has-text("Copier pour WhatsApp")');

    // Vérifier la notification de succès
    await expect(page.locator('text="Copié"')).toBeVisible();
  });

  test('admin ne devrait pas pouvoir changer le code d\'un admin', async ({ page }) => {
    await loginAsAdmin(page);

    await page.goto(`${ADMIN_URL}/clients`);
    await page.fill('input[placeholder="Chercher"]', TEST_ADMIN.email);
    await page.click(`button:has-text("${TEST_ADMIN.email}")`);

    // Essayer de cliquer sur "Nouveau code"
    const button = page.locator('button:has-text("Nouveau code")');

    // Le bouton devrait être désactivé ou afficher une erreur
    if (await button.isEnabled()) {
      await button.click();
      await expect(page.locator('text="compte administrateur"')).toBeVisible();
    }
  });
});

test.describe('Password Recovery - Login with Temporary Code', () => {

  test('devrait se connecter avec le code temporaire', async ({ page }) => {
    // Simuler: on a reçu le code par WhatsApp
    const temporaryCode = '123456'; // En test, on le sait

    await page.goto(`${BASE_URL}/login`);

    // Entrer le numéro
    await page.fill('input[placeholder*="numéro"]', TEST_USER.phone);

    // Entrer le code
    await page.fill('input[placeholder*="code"]', temporaryCode);

    // Soumettre
    await page.click('button:has-text("Se connecter")');

    // Vérifier la connexion (devrait être dans le dashboard ou compte)
    await page.waitForURL(/account|dashboard|home/);
  });

  test('devrait rejeter un code incorrect', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);

    // Entrer le numéro
    await page.fill('input[placeholder*="numéro"]', TEST_USER.phone);

    // Entrer un mauvais code
    await page.fill('input[placeholder*="code"]', '000000');

    // Soumettre
    await page.click('button:has-text("Se connecter")');

    // Vérifier le message d'erreur
    await expect(page.locator('text="Code incorrect"')).toBeVisible();
  });
});

test.describe('Password Recovery - Change Password', () => {

  test('devrait accéder au formulaire de changement de mot de passe', async ({ page }) => {
    // Supposant une connexion réussie avec le code temporaire
    await page.goto(`${BASE_URL}/account`);

    // Chercher le bouton ou lien "Changer mon mot de passe"
    await page.click('button:has-text("Changer mon mot de passe"), a:has-text("Changer mon mot de passe")');

    // Vérifier que le formulaire s'affiche
    await expect(page.locator('input[placeholder*="nouveau"]')).toBeVisible();
  });

  test('devrait rejeter un mot de passe trop court', async ({ page }) => {
    await page.goto(`${BASE_URL}/account/change-password`);

    // Entrer un mot de passe trop court
    await page.fill('input[placeholder*="nouveau"]', '12345');
    await page.fill('input[placeholder*="confirmation"]', '12345');

    // Soumettre
    await page.click('button:has-text("Changer")');

    // Vérifier le message d'erreur
    await expect(page.locator('text="au moins 6 caractères"')).toBeVisible();
  });

  test('devrait rejeter deux mots de passe différents', async ({ page }) => {
    await page.goto(`${BASE_URL}/account/change-password`);

    // Entrer deux mots de passe différents
    await page.fill('input[placeholder*="nouveau"]', 'NewPassword123');
    await page.fill('input[placeholder*="confirmation"]', 'DifferentPassword123');

    // Soumettre
    await page.click('button:has-text("Changer")');

    // Vérifier le message d'erreur
    await expect(page.locator('text="ne correspondent pas"')).toBeVisible();
  });

  test('devrait rejeter l\'ancien mot de passe', async ({ page }) => {
    // En test, on simule: ancien mot de passe = "OldPassword123"
    await page.goto(`${BASE_URL}/account/change-password`);

    // Entrer l'ancien mot de passe deux fois
    await page.fill('input[placeholder*="nouveau"]', 'OldPassword123');
    await page.fill('input[placeholder*="confirmation"]', 'OldPassword123');

    // Soumettre
    await page.click('button:has-text("Changer")');

    // Vérifier le message d'erreur
    await expect(page.locator('text="déjà le vôtre"')).toBeVisible();
  });

  test('devrait accepter et sauvegarder un nouveau mot de passe', async ({ page }) => {
    const newPassword = 'NewSecurePassword123';

    await page.goto(`${BASE_URL}/account/change-password`);

    // Entrer le nouveau mot de passe
    await page.fill('input[placeholder*="nouveau"]', newPassword);
    await page.fill('input[placeholder*="confirmation"]', newPassword);

    // Soumettre
    await page.click('button:has-text("Changer")');

    // Vérifier le message de succès
    await expect(page.locator('text="Mot de passe changé"')).toBeVisible();

    // Se déconnecter
    await page.click('button:has-text("Déconnexion")');

    // Se reconnecter avec le nouveau mot de passe
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[placeholder*="numéro"]', TEST_USER.phone);
    await page.fill('input[placeholder*="mot de passe"]', newPassword);
    await page.click('button:has-text("Se connecter")');

    // Vérifier la connexion réussie
    await page.waitForURL(/account|dashboard|home/);
  });
});

test.describe('Password Recovery - Security', () => {

  test('les champs de mot de passe doivent être type="password"', async ({ page }) => {
    await page.goto(`${BASE_URL}/account/change-password`);

    // Vérifier le type des champs
    const newPasswordField = page.locator('input[placeholder*="nouveau"]');
    const confirmField = page.locator('input[placeholder*="confirmation"]');

    expect(await newPasswordField.getAttribute('type')).toBe('password');
    expect(await confirmField.getAttribute('type')).toBe('password');
  });

  test('devrait utiliser HTTPS en production', async ({ page }) => {
    // En production seulement
    if (process.env.ENV === 'production') {
      await page.goto(`${BASE_URL}/account/change-password`);

      const url = page.url();
      expect(url).toMatch(/^https:\/\//);
    }
  });

  test('devrait demander la réauthentification si session expirée', async ({ page }) => {
    // Accéder à la page de changement de mot de passe sans être connecté
    await page.goto(`${BASE_URL}/account/change-password`);

    // Devrait rediriger vers la connexion
    await page.waitForURL(/login|auth/);
  });
});
