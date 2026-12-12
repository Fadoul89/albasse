/**
 * Metro configuration for Expo
 * Optimized for code-splitting and faster initial load
 */

const { getDefaultConfig } = require('@expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enable code-splitting for route-based lazy loading
config.resolver = {
  ...config.resolver,
  assetExts: [...config.resolver.assetExts, 'db'],
  sourceExts: [...config.resolver.sourceExts, 'mjs'],
};

// Optimize bundling
config.transformer = {
  ...config.transformer,
  enableBabelRCLookup: true,
  getTransformOptions: async () => ({
    transform: {
      experimentalImportSupport: false,
      inlineRequires: true,
    },
  }),
};

module.exports = config;
