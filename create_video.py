#!/usr/bin/env python3
"""
Script de création vidéo promotionnelle Albasse Shopping
Crée une vidéo de 30 secondes pour TikTok/Instagram
Utilise FFmpeg (gratuit)
"""

import os
import subprocess
from pathlib import Path
from typing import List

class AlbasseVideoCreator:
    def __init__(self, output_dir: str = "output_video"):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)

        # Couleurs marque
        self.BLUE_BG = "#072469"
        self.GOLD = "#D4AF37"
        self.WHITE = "#FFFFFF"

        # Dimensions vidéo
        self.WIDTH = 1080
        self.HEIGHT = 1920
        self.FPS = 30
        self.BITRATE = "20M"

    def run_ffmpeg(self, cmd: List[str]) -> bool:
        """Exécuter commande FFmpeg"""
        try:
            subprocess.run(cmd, check=True, capture_output=True)
            return True
        except subprocess.CalledProcessError as e:
            print(f"❌ Erreur FFmpeg: {e}")
            return False

    def create_text_video(self, duration: float, text: str, fontsize: int = 70,
                          color: str = None, output_file: str = None) -> str:
        """Créer vidéo avec texte centré"""
        if color is None:
            color = self.GOLD
        if output_file is None:
            output_file = f"temp_{len(list(self.output_dir.glob('temp_*')))}.mp4"

        output_path = self.output_dir / output_file

        cmd = [
            "ffmpeg",
            "-f", "lavfi",
            "-i", f"color={self.BLUE_BG}:s={self.WIDTH}x{self.HEIGHT}:d={duration}",
            "-vf", f"drawtext=text='{text}':fontsize={fontsize}:fontcolor={color}:x=(w-text_w)/2:y=(h-text_h)/2:font=Sans:fontweight=bold",
            "-y",
            str(output_path)
        ]

        print(f"  ⏳ Créant: {text}...")
        self.run_ffmpeg(cmd)
        return str(output_path)

    def create_image_montage(self, duration: float, image_paths: List[str],
                            transition: str = "fade", output_file: str = None) -> str:
        """Créer montage d'images avec transitions"""
        if output_file is None:
            output_file = f"montage_{len(list(self.output_dir.glob('montage_*')))}.mp4"

        output_path = self.output_dir / output_file

        if not image_paths:
            # Si pas d'images, créer fond de couleur
            cmd = [
                "ffmpeg",
                "-f", "lavfi",
                "-i", f"color={self.BLUE_BG}:s={self.WIDTH}x{self.HEIGHT}:d={duration}",
                "-y",
                str(output_path)
            ]
        else:
            # Avec images
            duration_per_image = duration / len(image_paths)

            # Créer filtrer FFmpeg pour montage
            filter_parts = []
            for i, img in enumerate(image_paths):
                filter_parts.append(f"[{i}:v]")

            filter_str = "".join(filter_parts) + f"concat=n={len(image_paths)}:v=1[out]"

            # Construction commande
            cmd = ["ffmpeg", "-y"]

            # Ajouter inputs
            for img in image_paths:
                cmd.extend(["-loop", "1", "-i", img, "-t", str(duration_per_image)])

            cmd.extend([
                "-filter_complex", filter_str,
                "-r", str(self.FPS),
                str(output_path)
            ])

        print(f"  ⏳ Créant montage ({duration}s)...")
        self.run_ffmpeg(cmd)
        return str(output_path)

    def add_music(self, video_file: str, audio_file: str, output_file: str = "final_with_audio.mp4") -> str:
        """Ajouter musique à la vidéo"""
        output_path = self.output_dir / output_file

        cmd = [
            "ffmpeg",
            "-i", video_file,
            "-i", audio_file,
            "-c:v", "copy",
            "-c:a", "aac",
            "-shortest",
            "-y",
            str(output_path)
        ]

        print(f"  🎵 Ajoutant musique...")
        self.run_ffmpeg(cmd)
        return str(output_path)

    def create_complete_video(self, product_images: dict = None, music_file: str = None) -> str:
        """Créer vidéo complète (30 secondes)"""

        print("════════════════════════════════════════")
        print("  🎬 CRÉATEUR VIDÉO ALBASSE SHOPPING")
        print("  Format: TikTok/Instagram (30s)")
        print("════════════════════════════════════════\n")

        segments = []

        # Intro (0-2s)
        print("[0:00-0:02] INTRO")
        intro = self.create_text_video(2, "ALBASSE SHOPPING 🛍️", fontsize=100, color=self.GOLD)
        segments.append(intro)

        # Montage Vêtements (2-8s)
        print("[0:02-0:08] MODE")
        clothes = self.create_image_montage(
            6,
            product_images.get('clothes', []) if product_images else [],
            output_file="montage_clothes.mp4"
        )
        segments.append(clothes)

        # Montage Montres (8-14s)
        print("[0:08-0:14] MONTRES")
        watches = self.create_image_montage(
            6,
            product_images.get('watches', []) if product_images else [],
            output_file="montage_watches.mp4"
        )
        segments.append(watches)

        # Montage Chaussures (14-20s)
        print("[0:14-0:20] CHAUSSURES")
        shoes = self.create_image_montage(
            6,
            product_images.get('shoes', []) if product_images else [],
            output_file="montage_shoes.mp4"
        )
        segments.append(shoes)

        # Montage Rapide (20-28s)
        print("[0:20-0:28] BEST-SELLERS")
        all_images = []
        if product_images:
            all_images = product_images.get('clothes', []) + product_images.get('watches', []) + product_images.get('shoes', [])

        bestsellers = self.create_image_montage(
            8,
            all_images,
            output_file="montage_bestsellers.mp4"
        )
        segments.append(bestsellers)

        # CTA Final (28-30s)
        print("[0:28-0:30] CTA")
        cta = self.create_text_video(
            2,
            "DÉCOUVRE NOS NOUVEAUTÉS\nLivraison Tchad 🚚",
            fontsize=60,
            color=self.WHITE
        )
        segments.append(cta)

        # Fusionner tous les segments
        print("\n🎬 Fusionnant les segments...")
        self._concat_videos(segments, "albasse_promo_30s_no_audio.mp4")

        # Ajouter musique si fournie
        final_video = self.output_dir / "albasse_promo_30s_no_audio.mp4"

        if music_file and os.path.exists(music_file):
            print("🎵 Ajoutant musique...")
            final_video = self.add_music(str(final_video), music_file, "albasse_promo_30s.mp4")

        # Nettoyer fichiers temporaires
        self._cleanup_temp_files()

        return final_video

    def _concat_videos(self, video_files: List[str], output_file: str) -> bool:
        """Concaténer vidéos"""
        concat_file = self.output_dir / "concat.txt"

        # Créer fichier concat
        with open(concat_file, 'w') as f:
            for vf in video_files:
                f.write(f"file '{vf}'\n")

        cmd = [
            "ffmpeg",
            "-f", "concat",
            "-safe", "0",
            "-i", str(concat_file),
            "-c", "copy",
            "-y",
            str(self.output_dir / output_file)
        ]

        result = self.run_ffmpeg(cmd)
        concat_file.unlink()  # Supprimer fichier concat

        return result

    def _cleanup_temp_files(self):
        """Supprimer fichiers temporaires"""
        for f in self.output_dir.glob("temp_*.mp4"):
            f.unlink()
        for f in self.output_dir.glob("montage_*.mp4"):
            f.unlink()

def main():
    # Créer vidéo
    creator = AlbasseVideoCreator("./video_output")

    # Exemple: sans images (juste fond et texte)
    final_video = creator.create_complete_video()

    print("\n✅ VIDÉO CRÉÉE AVEC SUCCÈS!")
    print(f"📁 Fichier: {final_video}")
    print(f"⏱️  Durée: 30 secondes")
    print(f"📱 Format: {creator.WIDTH}x{creator.HEIGHT} (vertical)")
    print(f"🎬 FPS: {creator.FPS}")
    print("\n💡 PROCHAINES ÉTAPES:")
    print("1. Ajouter vos photos produits")
    print("2. Ajouter musique (YouTube Audio Library)")
    print("3. Upload sur TikTok/Instagram")
    print("════════════════════════════════════════")

if __name__ == "__main__":
    main()
