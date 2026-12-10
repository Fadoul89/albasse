import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal } from 'react-native';
import { Image } from 'expo-image';
import { productColors } from './productTheme';

interface Props {
  images: string[];
  productName: string;
  layout?: 'mobile' | 'desktop';
}

export function ProductGallery({ images, productName, layout = 'mobile' }: Props) {
  const [activeImage, setActiveImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const safeImages = images.length > 0 ? images : [undefined];

  return (
    <View style={layout === 'desktop' ? styles.desktopWrap : undefined}>
      <View style={styles.frame}>
        <Pressable onPress={() => setZoomOpen(true)}>
          <Image
            source={{ uri: safeImages[activeImage] }}
            style={styles.mainImage}
            contentFit="cover"
            transition={150}
          />
        </Pressable>

        {images.length > 1 && (
          <ScrollView
            horizontal
            contentContainerStyle={styles.thumbRow}
            showsHorizontalScrollIndicator={false}
          >
            {images.map((uri, i) => (
              <Pressable key={uri} onPress={() => setActiveImage(i)}>
                <Image
                  source={{ uri }}
                  style={[styles.thumb, i === activeImage && styles.thumbActive]}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      <Modal visible={zoomOpen} transparent animationType="fade" onRequestClose={() => setZoomOpen(false)}>
        <Pressable style={styles.zoomBackdrop} onPress={() => setZoomOpen(false)}>
          <Image
            source={{ uri: safeImages[activeImage] }}
            style={styles.zoomImage}
            contentFit="contain"
            accessibilityLabel={productName}
          />
          <Pressable style={styles.zoomClose} onPress={() => setZoomOpen(false)}>
            <Text style={styles.zoomCloseText}>✕</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  desktopWrap: { flex: 1.05 },
  frame: {
    backgroundColor: productColors.card,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: productColors.cardBorder,
    padding: 8,
  },
  mainImage: { width: '100%', aspectRatio: 0.9, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 12 },
  thumbRow: { paddingTop: 8, gap: 8 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: productColors.divider,
  },
  thumbActive: { borderColor: productColors.gold, borderWidth: 2 },
  zoomBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomImage: { width: '92%', height: '80%' },
  zoomClose: {
    position: 'absolute',
    top: 48,
    right: 24,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: productColors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomCloseText: { color: productColors.cream, fontSize: 18 },
});
