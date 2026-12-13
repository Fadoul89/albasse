# 🎥 TikTok Live Avatar - Guide d'Implémentation

Bienvenue ! Ce guide vous explique comment configurer et utiliser l'avatar Zara pour faire des lives TikTok en direct.

## 📋 Architecture

```
┌─────────────────┐
│  Téléphone      │
│  (Caméra)       │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────┐
│  Expo App                       │
│  ├─ MediaPipe Pose Tracking     │  ◄── Tracking du corps + mains
│  ├─ Three.js Avatar Zara        │  ◄── Rendu 3D
│  └─ WebRTC Stream               │  ◄── Streaming vidéo
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  Backend API (Supabase)         │
│  ├─ RTMP Relay                  │  ◄── Transcode WebRTC → RTMP
│  ├─ Stream Sessions DB          │  ◄── Logs des sessions
│  └─ Metrics Recording           │  ◄── Stats en temps réel
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  TikTok Live RTMP Server        │
│  rtmp://live-xx.tiktok.com/     │
└─────────────────────────────────┘
```

## 🚀 Démarrage Rapide

### 1️⃣ Installer les dépendances

```bash
npm install
# ou
yarn install
```

### 2️⃣ Configurer les variables d'environnement

Créer un `.env.local` :

```bash
# Supabase
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# TikTok (optionnel, si vous avez une intégration API)
EXPO_PUBLIC_TIKTOK_CLIENT_ID=your-tiktok-client-id
```

### 3️⃣ Exécuter les migrations Supabase

```bash
# Depuis le dashboard Supabase
# Accédez à SQL Editor et exécutez:
# migrations/add_tiktok_live_streaming.sql

# Ou via CLI:
supabase migration up
```

### 4️⃣ Démarrer l'application

```bash
# Web (recommandé pour le streaming)
npm run web

# Mobile
npm run ios
# ou
npm run android
```

## 📱 Obtenir une Clé de Stream TikTok

### Option 1 : Via l'App TikTok (Recommandé)

1. **Ouvrez TikTok** et allez à votre profil
2. **Tapez sur les 3 lignes** (menu) → Paramètres
3. **Créer/Accéder au mode Creator**:
   - Si pas déjà creator: `Passer en compte Creator`
   - Allez à `Créateur` → `Accès aux outils`
4. **Trouver "Live"** dans les outils disponibles
5. **Allez à "Mes Lives"** ou **"Commencer un live"**
6. **Obtenez votre RTMP Key**:
   - Allez à `Paramètres du live` ou `Paramètres avancés`
   - Copiez votre `RTMP URL` et `Stream Key`

### Option 2 : Via l'API TikTok (Pour automatisation)

```bash
# 1. Authentifiez-vous via OAuth
# https://www.tiktok.com/oauth/authorize?client_id=YOUR_CLIENT_ID&scope=user.info.basic,live.access

# 2. Récupérez le stream key via API
curl -X GET "https://open.tiktokapis.com/v1/live/stream_access_tokens/" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## 🎬 Utiliser l'Avatar Zara pour un Live

### Via l'App

1. **Lancez l'app** → Allez à "Live Avatar"
2. **Autorisez l'accès** à la caméra (pour le tracking facial)
3. **Entrez votre Stream Key** TikTok
4. **Ajustez la qualité** (480p, 720p, 1080p)
5. **Appuyez sur "🎥 LIVE"** pour démarrer
6. **Zara bougera avec vous** ! 🤖✨

### Pendant le Live

- **FPS, Débit, Latence** s'affichent en haut
- **Les spectateurs TikTok** voient l'avatar Zara
- **Vos mouvements** contrôlent l'avatar
- **Appuyez sur "🔴 STOP"** pour arrêter

## 📊 Tracking: Comment Zara Suit Vos Mouvements

Zara utilise **MediaPipe** pour tracker:

| Partie | Tracking |
|--------|----------|
| **Tête** | Nez, yeux → Rotation tête |
| **Bras** | Coude, poignet → Flexion/extension |
| **Mains** | 21 landmarks par main → Gestes |
| **Jambes** | Hanche, genou → Inclinaison |
| **Posture** | Ensemble → Inclinaison corps |

### Points de tracking clés:
- `0` - Nez
- `11,12` - Épaules (gauche/droite)
- `13,14` - Coudes
- `15,16` - Poignets
- `21-22` - Mains (droite/gauche)

## ⚙️ Configuration Avancée

### Changer le style d'avatar

Modifiez `src/components/ZaraAvatar3D.tsx`:

```typescript
// Changer couleur de peau
const headMaterial = new THREE.MeshPhongMaterial({ color: 0xd4a574 });

// Changer couleur vêtement
const torsoMaterial = new THREE.MeshPhongMaterial({ color: 0xff6b9d });
```

### Optimiser la qualité

Dans `src/lib/tiktokLiveStreamer.ts`:

```typescript
const qualitySettings = {
  low: { width: 640, height: 360, frameRate: 30, maxBitrate: 1000000 },
  medium: { width: 1280, height: 720, frameRate: 60, maxBitrate: 2500000 },
  high: { width: 1920, height: 1080, frameRate: 60, maxBitrate: 5000000 },
};
```

### Ajouter de la musique

```typescript
// Dans LiveAvatarScreen.tsx
const audioStream = await navigator.mediaDevices.getUserMedia({ 
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  }
});
```

## 🔧 Troubleshooting

| Problème | Solution |
|----------|----------|
| **Avatar pas de mouvement** | Vérifier permissions caméra, lighting |
| **Stream lag** | Réduire qualité, vérifier débit internet |
| **Pas de micro** | Activer via paramètres navigateur |
| **Zara disparaît** | Vérifier `avatarContainerRef` est monté |
| **TikTok rejette stream** | Vérifier clé/URL, vérifier protocole RTMP |

## 📡 Endpoints API à Implémenter

Votre backend doit fournir:

```typescript
// POST /api/tiktok/rtmp
// Prend: { type: 'offer', sdp, streamKey, title }
// Retourne: { sdp: 'answer' }

// POST /api/tiktok/ice
// Prend: { candidate, sdpMLineIndex, sdpMid, streamKey }
// Retourne: { ok: true }
```

Voir: `src/lib/tiktokLiveStreamer.ts` pour les requêtes.

## 📈 Monitoring

Les stats enregistrées:
- **FPS**: Images par seconde
- **Bitrate**: Débit vidéo en Mbps
- **Dropped Frames**: Images perdues
- **Connection Time**: Latence RTT
- **Viewer Count**: Spectateurs en temps réel

Visibles dans Supabase:
```sql
SELECT * FROM stream_metrics 
WHERE stream_key = 'your_stream_key' 
ORDER BY recorded_at DESC;
```

## 🎁 Idées pour Améliorations

- [ ] Filtres AR temps réel
- [ ] Vêtements interchangeables pour Zara
- [ ] Expressions faciales avancées
- [ ] Intégration TikTok Gifts
- [ ] Chat en direct avec synthèse vocale
- [ ] Enregistrement automatique en replay
- [ ] Statistiques détaillées post-stream
- [ ] Partage sur Instagram, YouTube Shorts

## 🔐 Sécurité

**Important!**
- 🔒 Stockez `streamKey` de manière sécurisée
- 🔐 Validez toujours l'authentification utilisateur
- 🛡️ Utilisez HTTPS pour toute communication
- 🚫 Limitez les requêtes API (rate limiting)
- 📝 Loggez toutes les sessions

## 📞 Support

Si vous avez des questions:
1. Vérifiez les **migrations Supabase** sont appliquées
2. Vérifiez les **permissions de caméra/micro**
3. Testez le **Wi-Fi/4G** (5G recommandée)
4. Consultez les **logs navigateur** (F12)

## 📚 Ressources

- [MediaPipe Docs](https://developers.google.com/mediapipe)
- [Three.js Documentation](https://threejs.org/docs/)
- [TikTok Live API](https://developers.tiktok.com/doc/livestream-api)
- [WebRTC Guide](https://webrtc.org/getting-started)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)

---

**Bon stream! 🚀 Zara vous attend!** 👋
