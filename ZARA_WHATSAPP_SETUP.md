# ✨ Configuration Zara WhatsApp - Guide Complet

## 📋 Vue d'ensemble

La fonction `zara-whatsapp-promo` permet d'envoyer des **promotions automatiques** à vos clients par **WhatsApp**, organisés en **groupes** (loyaux, nouveaux, flash sales, etc.).

---

## 🔧 Étapes d'installation

### 1️⃣ Obtenir vos identifiants WhatsApp Business

Vous avez besoin de **3 informations** :

#### Option A: Créer un nouveau compte Business (Recommandé)

1. Allez sur: https://www.whatsapp.com/business/
2. Inscrivez-vous ou connectez-vous
3. Allez dans **Settings** → **API Setup**
4. Trouvez vos identifiants:
   - **Phone Number ID** (ex: `123456789`)
   - **Business Account ID** (ex: `987654321`)
   - **Access Token** (clé secrète - à générer dans Meta Apps)

#### Option B: Utiliser votre compte existant

Si vous avez déjà WhatsApp Business:

1. Allez sur: https://developers.facebook.com/apps
2. Sélectionnez votre app WhatsApp
3. Allez dans **WhatsApp** → **Configuration**
4. Copiez les 3 identifiants

**⚠️ IMPORTANT**: Gardez le **Access Token** SECRET! Ne jamais le partager ni le mettre en clair dans le code.

---

### 2️⃣ Configurer Supabase

#### Ajouter les variables d'environnement

Dans **Supabase** → **Project Settings** → **API** → **Environment Variables**:

Ajoutez ces 3 variables:

```
WHATSAPP_PHONE_ID = "votre_phone_id"
WHATSAPP_BUSINESS_ACCOUNT_ID = "votre_account_id"
WHATSAPP_ACCESS_TOKEN = "votre_access_token"
```

**Exemple:**
```
WHATSAPP_PHONE_ID = "123456789"
WHATSAPP_BUSINESS_ACCOUNT_ID = "987654321"
WHATSAPP_ACCESS_TOKEN = "EAABaBAB1234567890..."
```

#### Créer les tables SQL

1. Allez dans **Supabase** → **SQL Editor**
2. Créez une nouvelle requête
3. Copiez-collez le contenu de `/home/user/albasse/add-zara-whatsapp.sql`
4. Cliquez **Run** ✅

Cela crée:
- `zara_whatsapp_clients` (liste des clients)
- `zara_whatsapp_messages` (journal des envois)
- `zara_whatsapp_groups` (groupes de clients)

---

### 3️⃣ Déployer la fonction Supabase

```bash
# Terminal: déployer la fonction
supabase functions deploy zara-whatsapp-promo
```

Ou via l'interface:
1. **Supabase** → **Functions**
2. Vérifiez que `zara-whatsapp-promo` est listée ✅

---

### 4️⃣ Ajouter vos premiers clients

#### Manuellement (SQL)

```sql
select public.zara_whatsapp_add_client(
  '+235 99 123 456',  -- numéro de téléphone (format E.164: +235...)
  'Ahmed',             -- prénom du client
  'loyalty'            -- groupe: loyalty, new, flash, interested
);
```

#### Ou via une fonction Supabase (optionnel)

Créez un endpoint API pour importer des clients depuis votre CRM.

---

## 🚀 Utilisation

### Envoi manuel de promotions

#### Via l'API (HTTP POST)

```bash
curl -X POST https://votre-domain.supabase.co/functions/v1/zara-whatsapp-promo \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer votre_service_key" \
  -H "x-cron-secret: votre_secret" \
  -d '{
    "action": "send",
    "group": "loyalty"
  }'
```

**Réponse:**
```json
{
  "status": "ok",
  "sent": 15,
  "failed": 2,
  "total": 17,
  "group": "loyalty"
}
```

#### Paramètres disponibles

| Paramètre | Valeur | Description |
|-----------|--------|-------------|
| `action` | `send` | Envoyer des promotions |
| `group` | `loyalty` | Clients fidèles |
| | `new` | Nouveaux clients |
| | `flash` | Intéressés par flash sales |
| | `interested` | Par profil/intérêt |
| | `all` | Tous les clients |

---

## ⏰ Programmation automatique

### Planifier des envois quotidiens

Dans **Supabase** → **Scheduling** (ou utilisez un cron externe):

```json
{
  "action": "send",
  "group": "loyalty"
}
```

**Horaires recommandés:**

| Groupe | Heure | Raison |
|--------|-------|--------|
| Loyalty | 09:00 | Matin - commencent leur journée |
| New | 14:00 | Après-midi - pause déjeuner |
| Flash | 11:00 | Avant le déjeuner - urgence |
| Interested | 16:00 | Fin d'après-midi |

### Exemple: Cron avec GitHub Actions

```yaml
# .github/workflows/zara-whatsapp.yml
name: Zara WhatsApp Promos

on:
  schedule:
    - cron: '0 9 * * *'   # 09:00 tous les jours
    - cron: '0 11 * * *'  # 11:00 tous les jours
    - cron: '0 14 * * *'  # 14:00 tous les jours

jobs:
  send-promo:
    runs-on: ubuntu-latest
    steps:
      - name: Send WhatsApp promos
        run: |
          curl -X POST ${{ secrets.SUPABASE_URL }}/functions/v1/zara-whatsapp-promo \
            -H "Content-Type: application/json" \
            -H "x-cron-secret: ${{ secrets.CRON_SECRET }}" \
            -d '{"action":"send","group":"loyalty"}'
```

---

## 📊 Messages WhatsApp

### Format automatique

Les messages sont formatés automatiquement avec:

- 👋 Salutation personnalisée (prénom du client)
- 📍 Top 3 produits en promotion
- 💰 Prix avant/après
- 🔖 % de réduction
- ⚡ Flash sales
- 🔗 Lien direct au produit
- 📞 Appel à l'action (commander, contacter)

### Exemple de message envoyé:

```
Bonjour Ahmed! 👋

Merci d'être client fidèle d'Albasse Shopping!

📍 Nos meilleures promos :

1. T-shirt Bleu Premium
   💰 15,000 FCFA (était 25,000)
   🔖 Économisez 40%
   🔗 albasse.td/t-shirt-bleu

2. Chaussures Casual
   💰 35,000 FCFA
   ⚡ FLASH SALE!
   🔗 albasse.td/chaussures-casual

3. Montre Élégante
   💰 20,000 FCFA (était 30,000)
   🔖 Économisez 33%
   🔗 albasse.td/montre-elegante

📞 Besoin d'aide? Répondez à ce message
🛍️ Paiement à la livraison | 13 ans de confiance
```

---

## 🔍 Suivi et rapports

### Voir le rapport du jour

```bash
curl -X POST https://votre-domain.supabase.co/functions/v1/zara-whatsapp-promo \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: votre_secret" \
  -d '{
    "action": "report"
  }'
```

**Réponse:**
```json
{
  "status": "ok",
  "report": {
    "total_sent": 342,
    "total_failed": 8,
    "total_blocked": 2,
    "sent_today": 45,
    "failed_today": 1,
    "groups_summary": {
      "loyalty": 25,
      "new": 12,
      "flash": 8
    },
    "revenue_today": 850000
  }
}
```

### Vérifier les envois en base

Dans Supabase SQL:

```sql
-- Derniers envois
select * from public.zara_whatsapp_messages 
order by created_at desc 
limit 10;

-- Par groupe
select client_group, status, count(*) 
from public.zara_whatsapp_messages 
where created_at >= now() - interval '24 hours'
group by client_group, status;

-- Clients bloqués
select * from public.zara_whatsapp_clients 
where subscription_status = 'stopped';
```

---

## ⚙️ Configuration avancée

### Modifier les horaires d'envoi

```sql
update public.zara_whatsapp_groups
set send_time = '10:00'
where id = 'loyalty';
```

### Changer la fréquence (ex: tous les 2 jours)

```sql
update public.zara_whatsapp_groups
set frequency = 'custom'
where id = 'flash';
```

### Désactiver un groupe temporairement

```sql
update public.zara_whatsapp_groups
set enabled = false
where id = 'new';
```

---

## 🆘 Troubleshooting

### Erreur: "Identifiants WhatsApp manquants"

**Cause**: Variables d'environnement non configurées
**Solution**: Allez dans Supabase Settings → Variables d'environnement et vérifiez les 3 clés

### Erreur: "API WhatsApp - Invalid phone number"

**Cause**: Numéro mal formaté
**Solution**: Utilisez le format E.164: `+235` (pays) + numéro complet
- ❌ Mauvais: `99123456` ou `+235 99 123 456`
- ✅ Correct: `+23599123456`

### Certains clients reçoivent rien

**Cause 1**: Statut `stopped` (client a bloqué)
```sql
select * from public.zara_whatsapp_clients 
where subscription_status = 'stopped';
```

**Cause 2**: Numéro invalide
```sql
select * from public.zara_whatsapp_clients 
where phone_number not like '+235%';
```

### Tester manuellement

```bash
# Tester l'API
curl -X POST https://votre-domain.supabase.co/functions/v1/zara-whatsapp-promo \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: TEST" \
  -d '{"action":"send","group":"loyalty","dry":true}'
```

---

## 📞 Support

Questions? Contactez votre équipe Albasse Shopping ou consultez la [documentation WhatsApp API](https://developers.facebook.com/docs/whatsapp/cloud-api/reference).

**Happy messaging! 🚀**
