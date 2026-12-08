# Serveur de paiement Albasse Shopping — MoneyFusion

Serveur Express à déployer sur un VPS à **IP fixe** pour intégrer le paiement MoneyFusion.

---

## Pourquoi un VPS ?

MoneyFusion exige que vous enregistriez les adresses IP autorisées dans votre dashboard marchand.
Les Edge Functions Supabase (Deno Deploy) n'ont pas d'IP fixe ; un VPS, oui.

---

## Étape 1 — Louer un VPS

### Options recommandées (IP fixe incluse, ~5 €/mois)

| Fournisseur | Offre | Lien |
|-------------|-------|------|
| Hetzner | CX22 (2 vCPU, 4 Go, Ubuntu 24.04) | https://www.hetzner.com/cloud |
| DigitalOcean | Droplet Basic (1 vCPU, 1 Go) | https://www.digitalocean.com |
| Contabo | VPS S (4 vCPU, 8 Go) | https://contabo.com |

### Procédure Hetzner (exemple)

1. Créez un compte sur https://console.hetzner.cloud
2. Nouveau projet → **Add Server**
3. Choisissez : **Ubuntu 24.04** · **CX22** · région **Falkenstein** (EU)
4. Ajoutez votre clé SSH publique (ou notez le mot de passe root affiché une seule fois)
5. Cliquez **Create & Buy Now**
6. Dans quelques secondes, vous avez une IP fixe (ex. `123.45.67.89`)

---

## Étape 2 — Se connecter et préparer le serveur

```bash
# Depuis votre machine locale
ssh root@<VOTRE_IP>

# Mettre à jour
apt update && apt upgrade -y

# Installer Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Vérifier
node -v   # v20.x.x
npm -v
```

---

## Étape 3 — Déployer le serveur

```bash
# Sur le VPS
mkdir -p /opt/albasse-payment && cd /opt/albasse-payment

# Copier les fichiers (depuis votre machine locale)
# Option A — via scp
scp -r /chemin/local/payment-server/* root@<VOTRE_IP>:/opt/albasse-payment/

# Option B — via git (si le repo est privé, configurez une deploy key)
git clone https://github.com/fadoul89/albasse.git /tmp/albasse
cp -r /tmp/albasse/payment-server/* /opt/albasse-payment/

# Installer les dépendances
cd /opt/albasse-payment
npm install --production

# Créer le fichier .env
cp .env.example .env
nano .env   # remplissez MONEYFUSION_API_URL, VPS_URL, SUPABASE_URL, SUPABASE_SERVICE_KEY
```

Contenu `.env` à remplir :

```env
MONEYFUSION_API_URL=https://payin.moneyfusion.net/api/pay/VOTRE_TOKEN_MARCHAND
VPS_URL=https://123.45.67.89:3000
SUPABASE_URL=https://xtitsmmccpkelxfjyqyh.supabase.co
SUPABASE_SERVICE_KEY=eyJ...  # Service Role Key dans Supabase → Settings → API
PORT=3000
```

---

## Étape 4 — Lancer avec PM2 (redémarrage automatique)

```bash
npm install -g pm2

# Démarrer
pm2 start server.js --name albasse-payment

# Démarrer au boot
pm2 startup systemd
# Copiez-collez la commande affichée, puis :
pm2 save

# Vérifier les logs
pm2 logs albasse-payment
```

---

## Étape 5 — Ouvrir le port dans le firewall

```bash
# UFW (Ubuntu)
ufw allow 3000/tcp
ufw enable
ufw status
```

Si vous êtes sur Hetzner, ajoutez aussi une règle dans **Firewall** → **Add Rule** : TCP 3000.

---

## Étape 6 — Tester le serveur

```bash
# Depuis votre machine locale
curl -X POST http://<VOTRE_IP>:3000/pay \
  -H "Content-Type: application/json" \
  -d '{"orderId":"test-123","total":5000,"articles":[{"Sac":5000}],"telephone":"0600000000","nom":"Test User"}'
```

Vous devriez recevoir `{ "success": true, "paymentUrl": "https://payin.moneyfusion.net/..." }`.

---

## Étape 7 — Enregistrer l'IP dans MoneyFusion

1. Connectez-vous sur votre dashboard MoneyFusion marchand
2. Allez dans **Paramètres** → **Adresses IP autorisées**
3. Ajoutez `<VOTRE_IP>` (ex. `123.45.67.89`)
4. Enregistrez

> ⚠️ Sans cette étape, MoneyFusion refusera vos requêtes avec une erreur 403.

---

## Étape 8 — Mettre à jour l'app Albasse

Dans votre fichier `.env` local (et sur Expo EAS / Vercel), ajoutez :

```env
EXPO_PUBLIC_PAYMENT_SERVER_URL=http://123.45.67.89:3000
```

---

## Variables d'environnement

| Variable | Description |
|----------|-------------|
| `MONEYFUSION_API_URL` | URL de l'API de paiement (dashboard marchand MoneyFusion) |
| `VPS_URL` | URL publique du VPS, utilisée comme `webhook_url` |
| `SUPABASE_URL` | URL du projet Supabase |
| `SUPABASE_SERVICE_KEY` | Clé service role Supabase (ne pas exposer côté client) |
| `PORT` | Port d'écoute (défaut : 3000) |

---

## Endpoints

### `POST /pay`

```json
// Corps
{
  "orderId": "uuid-de-la-commande",
  "total": 5000,
  "articles": [{ "Sac en cuir": 5000 }],
  "telephone": "0600000000",
  "nom": "Jean Dupont"
}

// Réponse succès
{ "success": true, "paymentUrl": "https://payin.moneyfusion.net/payment/TOKEN/MERCHANT" }

// Réponse erreur
{ "success": false, "message": "Description de l'erreur" }
```

### `POST /webhook`

Reçoit les notifications MoneyFusion automatiquement. Aucune action manuelle requise.

Événements gérés :
- `payin.session.pending` → ignoré (statut inchangé)
- `payin.session.completed` → commande passée en `payée`
- `payin.session.cancelled` → commande passée en `annulée`
