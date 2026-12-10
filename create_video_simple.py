#!/usr/bin/env python3
"""
Script simple de création vidéo Albasse Shopping
30 secondes - TikTok/Instagram
Utilise FFmpeg
"""

import subprocess
import os
from pathlib import Path

def run_cmd(cmd):
    """Exécuter commande FFmpeg"""
    result = subprocess.run(cmd, shell=True, capture_output=True)
    if result.returncode != 0:
        print(f"Erreur: {result.stderr.decode()}")
        return False
    return True

def create_video():
    """Créer vidéo 30 secondes"""

    print("=" * 50)
    print("🎬 CRÉATEUR VIDÉO ALBASSE SHOPPING")
    print("Format: TikTok/Instagram (30s)")
    print("=" * 50)

    output_dir = Path("video_output")
    output_dir.mkdir(exist_ok=True)

    # Couleurs
    BLUE = "#072469"
    GOLD = "#D4AF37"
    WHITE = "#FFFFFF"

    # Dimensions
    W = 1080
    H = 1920
    FPS = 30

    files = []

    # === INTRO (0-2s) ===
    print("\n[0:00-0:02] INTRO")
    intro_file = str(output_dir / "intro.mp4")

    cmd = f'ffmpeg -f lavfi -i color={BLUE}:s={W}x{H}:d=2 ' \
          f'-vf "drawtext=text=\'ALBASSE SHOPPING\':fontsize=100:fontcolor={GOLD}:x=(w-text_w)/2:y=(h-text_h)/2:font=DejaVu-Sans-Bold" ' \
          f'-y "{intro_file}" 2>/dev/null'

    if run_cmd(cmd):
        files.append(intro_file)
        print("  ✅ Intro créée")

    # === MODE (2-8s) ===
    print("[0:02-0:08] MODE")
    mode_file = str(output_dir / "mode.mp4")

    cmd = f'ffmpeg -f lavfi -i color={BLUE}:s={W}x{H}:d=6 ' \
          f'-vf "drawtext=text=\'MODE\':fontsize=80:fontcolor={GOLD}:x=(w-text_w)/2:y=(h-text_h)/2:font=DejaVu-Sans-Bold" ' \
          f'-y "{mode_file}" 2>/dev/null'

    if run_cmd(cmd):
        files.append(mode_file)
        print("  ✅ MODE créée")

    # === MONTRES (8-14s) ===
    print("[0:08-0:14] MONTRES")
    montres_file = str(output_dir / "montres.mp4")

    cmd = f'ffmpeg -f lavfi -i color={BLUE}:s={W}x{H}:d=6 ' \
          f'-vf "drawtext=text=\'MONTRES\':fontsize=80:fontcolor={GOLD}:x=(w-text_w)/2:y=(h-text_h)/2:font=DejaVu-Sans-Bold" ' \
          f'-y "{montres_file}" 2>/dev/null'

    if run_cmd(cmd):
        files.append(montres_file)
        print("  ✅ MONTRES créée")

    # === CHAUSSURES (14-20s) ===
    print("[0:14-0:20] CHAUSSURES")
    chaussures_file = str(output_dir / "chaussures.mp4")

    cmd = f'ffmpeg -f lavfi -i color={BLUE}:s={W}x{H}:d=6 ' \
          f'-vf "drawtext=text=\'CHAUSSURES\':fontsize=80:fontcolor={GOLD}:x=(w-text_w)/2:y=(h-text_h)/2:font=DejaVu-Sans-Bold" ' \
          f'-y "{chaussures_file}" 2>/dev/null'

    if run_cmd(cmd):
        files.append(chaussures_file)
        print("  ✅ CHAUSSURES créée")

    # === BEST-SELLERS (20-28s) ===
    print("[0:20-0:28] BEST-SELLERS")
    bestsellers_file = str(output_dir / "bestsellers.mp4")

    cmd = f'ffmpeg -f lavfi -i color={BLUE}:s={W}x{H}:d=8 ' \
          f'-vf "drawtext=text=\'BEST-SELLERS\':fontsize=80:fontcolor={GOLD}:x=(w-text_w)/2:y=(h-text_h)/2:font=DejaVu-Sans-Bold" ' \
          f'-y "{bestsellers_file}" 2>/dev/null'

    if run_cmd(cmd):
        files.append(bestsellers_file)
        print("  ✅ BEST-SELLERS créée")

    # === CTA (28-30s) ===
    print("[0:28-0:30] CTA")
    cta_file = str(output_dir / "cta.mp4")

    cmd = f'ffmpeg -f lavfi -i color={BLUE}:s={W}x{H}:d=2 ' \
          f'-vf "drawtext=text=\'DECOUVRE NOS NOUVEAUTES\':fontsize=70:fontcolor={WHITE}:x=(w-text_w)/2:y=(h-text_h)/2:font=DejaVu-Sans-Bold" ' \
          f'-y "{cta_file}" 2>/dev/null'

    if run_cmd(cmd):
        files.append(cta_file)
        print("  ✅ CTA créée")

    # === FUSIONNER ===
    print("\n🎬 Fusionnant les segments...")

    concat_file = output_dir / "concat.txt"
    with open(concat_file, 'w') as f:
        for file in files:
            f.write(f"file '{file}'\n")

    final_video = str(output_dir / "albasse_promo_30s.mp4")
    cmd = f'ffmpeg -f concat -safe 0 -i "{concat_file}" -c copy -y "{final_video}" 2>/dev/null'

    if run_cmd(cmd):
        print(f"✅ Vidéo créée!")

    # Résumé
    print("\n" + "=" * 50)
    print("✅ VIDÉO CRÉÉE AVEC SUCCÈS!")
    print(f"📁 Fichier: {final_video}")
    print(f"⏱️  Durée: 30 secondes")
    print(f"📱 Format: {W}x{H} (vertical)")
    print(f"🎬 FPS: {FPS}")
    print("\n💡 PROCHAINES ÉTAPES:")
    print("1. Ajouter vos photos produits")
    print("2. Ajouter musique (YouTube Audio Library)")
    print("3. Upload sur TikTok/Instagram")
    print("=" * 50)

if __name__ == "__main__":
    create_video()
