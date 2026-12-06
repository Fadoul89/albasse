# OpenJarvis Integration Guide

OpenJarvis est un framework IA local-first qui permet à Albasse de bénéficier d'une intelligence artificielle personnalisée fonctionnant en grande partie localement.

## 🎯 Qu'est-ce que OpenJarvis ?

OpenJarvis est une plateforme d'agents IA qui :
- Exécute les modèles localement quand possible (via Ollama)
- S'intègre avec Supabase pour accéder à vos données
- Fournit des outils et des skills réutilisables
- Fonctionne comme un backend API pour votre app Expo

## 🚀 Installation

### 1. Configuration initiale

```bash
npm run setup:openjarvis
```

Cela va :
- Créer la structure `.openjarvis/`
- Configurer l'intégration Supabase
- Installer les dépendances npm nécessaires

### 2. Configurer `.env`

Mettez à jour votre `.env` avec vos credentials Supabase :

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
OPENJARVIS_ENABLED=true
OPENJARVIS_BASE_URL=http://localhost:8000
```

### 3. Démarrer OpenJarvis

```bash
# Terminal 1 - Démarrer OpenJarvis backend
npm run openjarvis:start

# Terminal 2 - Démarrer l'app Expo
npm run start
```

Ou démarrer les deux simultanément :

```bash
npm run openjarvis:dev
```

## 📱 Utiliser OpenJarvis dans Albasse

### Exemple : Rechercher des produits

```typescript
import { getOpenJarvisService } from './services/openjarvis';

const jarvis = getOpenJarvisService();

// Chercher des produits
const results = await jarvis.searchProducts('t-shirt bleu');
console.log(results.response);

// Ou avec une requête personnalisée
const response = await jarvis.query('Quels sont les produits tendance cette semaine ?');
```

### Exemple : Obtenir des recommandations

```typescript
const recommendations = await jarvis.getRecommendations(userId);
console.log(recommendations.response);
```

### Exemple : Analyser les commandes

```typescript
const analysis = await jarvis.analyzeOrders(userId);
console.log(analysis.response);
```

## 🛠 Outils disponibles

| Outil | Description |
|-------|-------------|
| `query()` | Requête générale à l'agent |
| `searchProducts()` | Chercher des produits |
| `getRecommendations()` | Recommandations personnalisées |
| `analyzeOrders()` | Analyser l'historique de commandes |
| `querySupabaseData()` | Requête directe Supabase |
| `getModels()` | Lister les modèles disponibles |
| `health()` | Vérifier l'état du service |

## 🔌 Architecture

```
┌─────────────────────────────────────┐
│   Albasse Expo App (React Native)   │
├─────────────────────────────────────┤
│  OpenJarvisService (TypeScript)     │
├─────────────────────────────────────┤
│   OpenJarvis Backend (Python)       │
├─────────────────────────────────────┤
│  ┌──────────────────────────────┐   │
│  │ Supabase   │ Ollama  │ Tools  │   │
│  └──────────────────────────────┘   │
└─────────────────────────────────────┘
```

## 📚 Skills (Outils disponibles)

OpenJarvis utilise des "skills" pour étendre les capacités de l'agent.

### Skill Supabase

Localisé dans `.openjarvis/skills/supabase-integration.yaml`

```yaml
tools:
  - query_database: Interroger la base de données
  - get_products: Récupérer les produits
  - get_user_orders: Récupérer les commandes
  - get_recommendations: Obtenir des recommandations
```

## 🔧 Configuration avancée

### Modèle local (Ollama)

Pour utiliser des modèles localement :

```env
OPENJARVIS_LOCAL_MODE=true
OPENJARVIS_MODEL=mistral
```

Installer Ollama :
```bash
curl https://ollama.ai/install.sh | sh
ollama pull mistral
```

### Modèle cloud (OpenAI)

```env
OPENJARVIS_LOCAL_MODE=false
OPENJARVIS_MODEL=gpt-4o-mini
OPENAI_API_KEY=your-api-key
```

## 🐛 Dépannage

### OpenJarvis ne démarre pas

```bash
# Vérifier l'état de santé
curl http://localhost:8000/health
```

### Erreur de connexion Supabase

Vérifier que `SUPABASE_URL` et `SUPABASE_ANON_KEY` sont correctement définis dans `.env`

### Performance lente

Si vous utilisez un modèle cloud, la première requête peut être lente. Les requêtes suivantes seront plus rapides grâce au cache.

## 📖 Ressources

- [Documentation OpenJarvis](https://open-jarvis.github.io/OpenJarvis/)
- [Documentation Supabase](https://supabase.com/docs)
- [Expo Documentation](https://docs.expo.dev/versions/v57.0.0/)

## 🤝 Support

Pour des problèmes :
1. Vérifier les logs : `tail -f .openjarvis/logs.json`
2. Consulter le Discord OpenJarvis
3. Ouvrir une issue sur GitHub Albasse
