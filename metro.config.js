// Configurazione Metro.
// Le aggiunte servono solo alla versione web (usata per anteprime e screenshot di sviluppo):
// expo-sqlite su web carica SQLite come WebAssembly e richiede isolamento cross-origin.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  return middleware(req, res, next);
};

module.exports = config;
