#!/usr/bin/env node

/**
 * Image Optimization Script for Albasse Shopping
 * Converts images to WebP, compresses, and generates responsive variants
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Configuration
const SOURCE_DIRS = [
  'public',
  'public/product-images',
  'assets'
];

const OUTPUT_DIR = 'public/optimized';
const SIZES = {
  thumbnail: 100,
  small: 300,
  medium: 600,
  large: 1200,
  xlarge: 2000
};

const QUALITY = {
  webp: 80,
  jpeg: 85,
  png: 80
};

async function ensureOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

async function optimizeImage(inputPath, outputFileName) {
  try {
    const image = sharp(inputPath);
    const metadata = await image.metadata();

    console.log(`📸 Processing: ${outputFileName}`);

    // Get original filename without extension
    const baseName = path.parse(outputFileName).name;

    // 1. Convert to WebP (primary format)
    for (const [sizeName, width] of Object.entries(SIZES)) {
      const height = Math.round((width / metadata.width) * metadata.height);
      await image
        .resize(width, height, {
          fit: 'cover',
          position: 'center',
          withoutEnlargement: true
        })
        .webp({ quality: QUALITY.webp })
        .toFile(path.join(OUTPUT_DIR, `${baseName}-${sizeName}.webp`));

      console.log(`  ✅ ${baseName}-${sizeName}.webp (${width}px)`);
    }

    // 2. Keep JPEG fallback for older browsers
    await sharp(inputPath)
      .resize(SIZES.large, Math.round((SIZES.large / metadata.width) * metadata.height), {
        fit: 'cover',
        withoutEnlargement: true
      })
      .jpeg({ quality: QUALITY.jpeg, progressive: true })
      .toFile(path.join(OUTPUT_DIR, `${baseName}-fallback.jpg`));

    console.log(`  ✅ ${baseName}-fallback.jpg (fallback)`);

  } catch (error) {
    console.error(`❌ Error processing ${outputFileName}:`, error.message);
  }
}

async function processDirectory(dir) {
  if (!fs.existsSync(dir)) {
    console.log(`⚠️  Directory not found: ${dir}`);
    return;
  }

  const files = fs.readdirSync(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      await processDirectory(fullPath);
    } else {
      const ext = path.extname(file).toLowerCase();
      if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
        await optimizeImage(fullPath, file);
      }
    }
  }
}

async function main() {
  console.log('🚀 Starting image optimization...\n');

  await ensureOutputDir();

  for (const dir of SOURCE_DIRS) {
    console.log(`\n📁 Processing directory: ${dir}`);
    await processDirectory(dir);
  }

  console.log('\n✨ Image optimization complete!\n');
  console.log('📊 Summary:');
  console.log('  - WebP format: Primary (better compression)');
  console.log('  - JPEG fallback: For older browsers');
  console.log('  - Responsive sizes: thumbnail, small, medium, large, xlarge');
  console.log('  - Quality: WebP=80, JPEG=85');
  console.log('\nOutput directory: public/optimized/');
}

main().catch(console.error);