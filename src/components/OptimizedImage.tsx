/**
 * OptimizedImage Component
 * Automatically handles responsive images with WebP + fallback
 * Implements lazy loading and native Image optimization
 */

import React from 'react';

interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
  sizes?: string;
  onLoad?: () => void;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  priority = false,
  className,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  onLoad
}) => {
  // Extract filename without extension
  const filename = src.split('/').pop()?.split('.')[0] || '';
  const baseUrl = '/optimized';

  // Build srcSet for responsive images
  const webpSrcSet = [
    `${baseUrl}/${filename}-thumbnail.webp 100w`,
    `${baseUrl}/${filename}-small.webp 300w`,
    `${baseUrl}/${filename}-medium.webp 600w`,
    `${baseUrl}/${filename}-large.webp 1200w`,
    `${baseUrl}/${filename}-xlarge.webp 2000w`
  ].join(', ');

  const jpegSrcSet = [
    `${src} ${width || 1200}w`,
    `${baseUrl}/${filename}-fallback.jpg 1200w`
  ].join(', ');

  return (
    <picture>
      {/* WebP Format - Modern browsers */}
      <source
        srcSet={webpSrcSet}
        sizes={sizes}
        type="image/webp"
      />

      {/* JPEG Fallback - Older browsers */}
      <source
        srcSet={jpegSrcSet}
        sizes={sizes}
        type="image/jpeg"
      />

      {/* Final fallback img tag */}
      <img
        src={`${baseUrl}/${filename}-fallback.jpg`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={className}
        onLoad={onLoad}
        style={{
          display: 'block',
          maxWidth: '100%',
          height: 'auto'
        }}
      />
    </picture>
  );
};

export default OptimizedImage;