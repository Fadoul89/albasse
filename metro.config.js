/**
 * Metro configuration for Expo
 * Optimized for code-splitting and faster initial load
 */

module.exports = {
  resolver: {
    assetExts: ['db'],
    sourceExts: ['mjs', 'js', 'json', 'ts', 'tsx'],
  },
  transformer: {
    enableBabelRCLookup: true,
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};
