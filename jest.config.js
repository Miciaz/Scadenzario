// babel-preset-expo è una dipendenza di expo: lo risolviamo da lì invece di duplicarlo.
const babelPresetExpo = require.resolve('babel-preset-expo', { paths: [require.resolve('expo')] });

const expoPreset = require('jest-expo/android/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      // Logica pura e livello dati: ambiente Node, nessun componente React Native.
      displayName: 'unit',
      testEnvironment: 'node',
      transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: [babelPresetExpo] }] },
      testMatch: ['<rootDir>/src/**/*.test.ts'],
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
    },
    {
      // Componenti e navigazione.
      displayName: 'ui',
      preset: 'jest-expo/android',
      testMatch: ['<rootDir>/src/**/*.test.tsx'],
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
      setupFilesAfterEnv: ['<rootDir>/test/setup-ui.ts'],
      // Pattern predefiniti di jest-expo, più le librerie i18n distribuite come ESM.
      transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((p) =>
        p.endsWith('standard-navigation))') ? p.replace('standard-navigation))', 'standard-navigation|i18next|react-i18next))') : p,
      ),
    },
  ],
};
