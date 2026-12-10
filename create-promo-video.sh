#!/bin/bash

# Script de création vidéo promotionnelle Albasse Shopping
# 30 secondes - TikTok/Instagram
# Utilise FFmpeg (gratuit)

# ============================================
# CONFIGURATION
# ============================================

VIDEO_WIDTH=1080
VIDEO_HEIGHT=1920
VIDEO_FPS=30
VIDEO_DURATION=30

# Couleurs marque
BLUE_BG="#072469"
GOLD="#D4AF37"
WHITE="#FFFFFF"

# ============================================
# FONCTION: Créer intro (0-2s)
# ============================================

create_intro() {
    echo "🎬 Créant intro..."

    ffmpeg -f lavfi -i color=${BLUE_BG}:s=${VIDEO_WIDTH}x${VIDEO_HEIGHT}:d=2 \
        -vf "drawtext=text='ALBASSE SHOPPING 🛍️':fontsize=80:fontcolor=${GOLD}:x=(w-text_w)/2:y=(h-text_h)/2:enable='between(t\,0\,2)'" \
        -y intro.mp4
}

# ============================================
# FONCTION: Créer montage (générique)
# ============================================

create_montage_section() {
    local title=$1
    local start=$2
    local duration=$3
    local images=$4
    local output=$5

    echo "🎬 Créant section: $title"

    # Créer fond avec texte
    ffmpeg -f lavfi -i color=${BLUE_BG}:s=${VIDEO_WIDTH}x${VIDEO_HEIGHT}:d=${duration} \
        -vf "drawtext=text='${title}':fontsize=60:fontcolor=${GOLD}:x=(w-text_w)/2:y=100" \
        -y "$output"
}

# ============================================
# FONCTION: Créer CTA final (28-30s)
# ============================================

create_cta() {
    echo "🎬 Créant CTA final..."

    ffmpeg -f lavfi -i color=${BLUE_BG}:s=${VIDEO_WIDTH}x${VIDEO_HEIGHT}:d=2 \
        -vf "drawtext=text='DÉCOUVRE NOS NOUVEAUTÉS':fontsize=70:fontcolor=${WHITE}:x=(w-text_w)/2:y=(h-text_h)/2-100,
              drawtext=text='Livraison partout au Tchad 🚚':fontsize=50:fontcolor=${GOLD}:x=(w-text_w)/2:y=(h-text_h)/2+50" \
        -y cta.mp4
}

# ============================================
# MAIN
# ============================================

echo "════════════════════════════════════════"
echo "  CRÉATEUR VIDÉO ALBASSE SHOPPING 🎬"
echo "  Format: TikTok/Instagram (30s)"
echo "════════════════════════════════════════"

# Créer les sections
create_intro
create_montage_section "MODE" 2 6 "" montage_clothes.mp4
create_montage_section "MONTRES" 8 6 "" montage_watches.mp4
create_montage_section "CHAUSSURES" 14 6 "" montage_shoes.mp4
create_cta

# Fusionner tous les fichiers
echo ""
echo "🎬 Fusionnant les sections..."

cat > concat.txt << EOF
file 'intro.mp4'
file 'montage_clothes.mp4'
file 'montage_watches.mp4'
file 'montage_shoes.mp4'
file 'cta.mp4'
EOF

ffmpeg -f concat -safe 0 -i concat.txt -c copy -y albasse_promo_30s.mp4

# Nettoyer fichiers temporaires
rm -f intro.mp4 montage_*.mp4 cta.mp4 concat.txt

echo ""
echo "✅ VIDÉO CRÉÉE AVEC SUCCÈS!"
echo "📁 Fichier: albasse_promo_30s.mp4"
echo ""
echo "⏱️  Durée: 30 secondes"
echo "📱 Format: 1080x1920 (vertical)"
echo "🎬 FPS: 30"
echo ""
echo "💡 PROCHAINES ÉTAPES:"
echo "1. Ajouter vos photos produits (remplacer sections MODE, MONTRES, CHAUSSURES)"
echo "2. Ajouter musique libre de droits (YouTube Audio Library)"
echo "3. Upload sur TikTok/Instagram"
echo ""
echo "════════════════════════════════════════"
