# ⚡ Zara WhatsApp - Configuration Ultra-Rapide

## 🚀 Étapes pour démarrer (10 minutes)

### 1️⃣ **Créer les tables dans Supabase** ✅

Dans **Supabase SQL Editor**:
```sql
-- Copiez-collez le contenu de: add-zara-whatsapp.sql
-- Cliquez RUN
```

✅ **Status**: Tables créées!

---

### 2️⃣ **Ajouter votre numéro WhatsApp**

Dans **Supabase SQL Editor**:
```sql
-- Copiez-collez le contenu de: add-zara-whatsapp-clients.sql
-- Cliquez RUN
```

✅ **Status**: Client ajouté (+23599221017)!

---

### 3️⃣ **Déployer la fonction Supabase**

```bash
# Terminal
cd /home/user/albasse
supabase functions deploy zara-whatsapp-promo
```

✅ **Status**: Fonction déployée!

---

### 4️⃣ **Ajouter les tokens WhatsApp** (PLUS TARD)

Une fois que vous avez vos identifiants WhatsApp:

Dans **Supabase Settings** → **Environment Variables**:

```
WHATSAPP_PHONE_ID = "votre_id"
WHATSAPP_BUSINESS_ACCOUNT_ID = "votre_id"
WHATSAPP_ACCESS_TOKEN = "votre_token"
```

---

## 📱 Structure créée

```
✅ Table: zara_whatsapp_clients
   - +23599221017 (Albasse Shop) [loyalty]

✅ Table: zara_whatsapp_messages
   - Journal des envois

✅ Table: zara_whatsapp_groups
   - loyalty, new, flash, interested

✅ Fonction: zara-whatsapp-promo
   - Envoi de promotions
```

---

## 🎯 Prochaines étapes

**Une fois les tokens ajoutés, testez:**

```bash
curl -X POST https://votre-domain.supabase.co/functions/v1/zara-whatsapp-promo \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: votre_secret" \
  -d '{
    "action": "send",
    "group": "loyalty"
  }'
```

---

## 📞 Besoin d'aide?

Consultez: `ZARA_WHATSAPP_SETUP.md` (guide complet)

Bonne chance! 🚀
