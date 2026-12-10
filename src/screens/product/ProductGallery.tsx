import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal } from 'react-native';
import { Image } from 'expo-image';
import { colors, radius, spacing } from '../../theme';

interface Props {
  images: string[];
  productName: string;
  mainImageStyle?: object;
  layout?: 'mobile' | 'desktop';
}

export function ProductGallery({ images, productName, mainImageStyle, layout = 'mobile' }: Props) {
  const [activeImage, setActiveImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const safeImages = images.length > 0 ? images : [undefined];

  return (
    <View style={layout === 'desktop' ? styles.desktopWrap : undefined}>
      <Pressable onPress={() => setZoomOpen(true)}>
        <Image
          source={{ uri: safeImages[activeImage] }}
          style={[styles.mainImage, mainImageStyle]}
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
  mainImage: { width: '100%', aspectRatio: 0.85, backgroundColor: colors.panel, borderRadius: radius.md },
  thumbRow: { paddingVertical: spacing.sm, gap: 8 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbActive: { borderColor: colors.gold, borderWidth: 2 },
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
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomCloseText: { color: colors.cream, fontSize: 18 },
});
