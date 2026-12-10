# 📹 GUIDE: Créer votre vidéo promo 30s avec FFmpeg

**Gratuit 100% | Sans logiciel lourd | Super rapide**

---

## 🎯 RÉSUMÉ RAPIDE

Vous avez maintenant :
- ✅ **Storyboard détaillé** (`ALBASSE_VIDEO_30s_TIKTOK.md`)
- ✅ **Script Python** (`create_video.py`) - Automatise TOUT
- ✅ **Script Bash** (`create-promo-video.sh`) - Alternative simple

---

## 🚀 OPTION 1: Script Python (RECOMMANDÉ)

### Installation (5 minutes)

**Sur Windows/Mac/Linux:**

```bash
# 1. Installer FFmpeg
# Windows: Télécharger depuis https://ffmpeg.org/download.html
# Mac: brew install ffmpeg
# Linux: sudo apt-get install ffmpeg

# 2. Installer Python (si pas déjà)
# https://www.python.org/downloads/

# 3. Télécharger les scripts
# Clonez le repo ou copiez les fichiers
```

### Utilisation

```bash
# Exécuter le script
python3 create_video.py

# Résultat: albasse_promo_30s.mp4 dans ./video_output/
```

**C'est TOUT!** Le script génère une vidéo basique avec :
- ✅ Intro ALBASSE SHOPPING (2s)
- ✅ Montages sections (Mode, Montres, Chaussures)
- ✅ CTA final avec logo

---

## 📸 OPTION 2: Ajouter VOS photos produits

### Préparation

1. **Préparez vos photos** (JPG/PNG):
```
photos/
├── clothes/
│   ├── robe1.jpg
│   ├── jacket.jpg
│   └── ...
├── watches/
│   ├── montre1.jpg
│   └── montre2.jpg
└── shoes/
    ├── sneaker.jpg
    └── formal_shoes.jpg
```

2. **Modifier le script Python**:
```python
# Dans main():
product_images = {
    'clothes': ['photos/clothes/robe1.jpg', 'photos/clothes/jacket.jpg', ...],
    'watches': ['photos/watches/montre1.jpg', 'photos/watches/montre2.jpg'],
    'shoes': ['photos/shoes/sneaker.jpg', 'photos/shoes/formal_shoes.jpg']
}

final_video = creator.create_complete_video(product_images=product_images)
```

3. **Exécuter**:
```bash
python3 create_video.py
```

---

## 🎵 AJOUTER MUSIQUE

### 1. Télécharger musique libre de droits

**YouTube Audio Library** (meilleur):
- Allez sur https://www.youtube.com/audiolibrary
- Cherchez: "Upbeat", "Pop", "Energetic" (120+ BPM)
- Téléchargez en MP3

**Autres sources**:
- Pixabay Music: https://pixabay.com/music/
- Pexels: https://www.pexels.com/music/
- Bensound: https://www.bensound.com/

### 2. Ajouter à la vidéo

**Option A: Script Python**
```python
# Modifier main():
music_file = "musique.mp3"
final_video = creator.create_complete_video(
    product_images=product_images,
    music_file=music_file
)
```

**Option B: FFmpeg manuel**
```bash
ffmpeg -i albasse_promo_30s.mp4 -i musique.mp3 \
  -c:v copy -c:a aac -shortest \
  albasse_promo_30s_with_music.mp4
```

---

## ⚙️ OPTION 3: Script Bash (Plus simple)

```bash
# Exécuter
bash create-promo-video.sh

# Résultat: albasse_promo_30s.mp4
```

**Avantage**: Super basique  
**Désavantage**: Moins flexible

---

## 📋 CHECKLIST PRODUCTION

- [ ] FFmpeg installé
- [ ] Python 3 installé
- [ ] Photos produits préparées (optionnel)
- [ ] Musique téléchargée (optionnel)
- [ ] Scripts copiés en local
- [ ] Exécuter script
- [ ] Vérifier vidéo résultante
- [ ] Upload TikTok/Instagram

---

## 🎬 RÉSULTATS ATTENDUS

Vidéo générée:
- ✅ **Résolution**: 1080x1920 (vertical)
- ✅ **Durée**: 30 secondes
- ✅ **FPS**: 30
- ✅ **Format**: MP4 (compatible TikTok/Instagram)
- ✅ **Taille**: ~50-100 MB

---

## 🚨 TROUBLESHOOTING

### FFmpeg pas reconnu
```bash
# Vérifier installation
ffmpeg -version

# Si erreur:
# Windows: Ajouter FFmpeg au PATH
# Mac: brew install ffmpeg
# Linux: sudo apt-get install ffmpeg
```

### Python pas reconnu
```bash
# Vérifier
python3 --version

# Si erreur: installer depuis python.org
```

### Vidéo vide ou sans couleur
- Vérifier codes couleur hex (#072469, #D4AF37)
- Vérifier syntaxe FFmpeg
- Exécuter avec messages d'erreur: `python3 -u create_video.py`

---

## 🎯 PROCHAINES ÉTAPES

### 1. Générer vidéo basique
```bash
python3 create_video.py
```

### 2. Ajouter vos photos
Modifier `create_video.py` avec vos chemins

### 3. Ajouter musique
Télécharger depuis YouTube Audio Library

### 4. Upload TikTok
1. Ouvrir TikTok
2. Créer → Upload vidéo
3. Sélectionner `albasse_promo_30s_with_music.mp4`
4. Ajouter caption: "Découvre nos nouveautés ! Lien en bio"
5. Publier!

---

## 💡 CONSEILS PRO

**Photos produits**:
- Bon éclairage
- Fond blanc ou neutre
- Formats similaires
- Au moins 50 images pour variété

**Musique**:
- 120-130 BPM (énergique)
- Sans paroles (focus produits)
- Libre de droits 100%
- Exactement 30 secondes (ou script adapte)

**Timing**:
- Transitions au rythme de la musique
- Pas trop de texte
- CTA clair et lisible

---

## 📞 SUPPORT

Si problème:
1. Vérifier FFmpeg installé
2. Lire messages d'erreur du script
3. Consulter doc FFmpeg: https://ffmpeg.org/documentation.html

---

**Créé pour Albasse Shopping**  
**Date**: 10 décembre 2026  
**Version**: 1.0  

✨ **Bon tournage!** ✨
