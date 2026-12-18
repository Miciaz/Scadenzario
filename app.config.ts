import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Configurazione Expo dinamica.
 *
 * APP_VARIANT (impostata dai profili in eas.json) separa la development build
 * dalla versione di produzione, così le due app possono coesistere sullo stesso telefono.
 */
type Variant = 'development' | 'preview' | 'production';

const VARIANT = (process.env.APP_VARIANT as Variant | undefined) ?? 'development';

/** Application ID definitivo: non deve più cambiare dopo la prima pubblicazione. */
const BASE_PACKAGE = 'it.miciazprogrammer.scadenzario';
const BASE_NAME = 'Scadenzario';

/**
 * ID del progetto EAS. Si ottiene con `npx eas-cli@latest init`:
 * con una configurazione dinamica il comando non può scriverlo da solo, va incollato qui.
 */
const EAS_PROJECT_ID: string | undefined = undefined;

const variantSuffix: Record<Variant, { pkg: string; name: string }> = {
  development: { pkg: '.dev', name: ' (Dev)' },
  preview: { pkg: '.preview', name: ' (Preview)' },
  production: { pkg: '', name: '' },
};

/**
 * Permessi che le librerie native potrebbero aggiungere ma che l'app non usa.
 * Il Photo Picker di sistema e il Document Picker (SAF) non richiedono permessi di lettura.
 */
const BLOCKED_PERMISSIONS = [
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_AUDIO',
  'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
  'android.permission.RECORD_AUDIO',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: BASE_NAME + variantSuffix[VARIANT].name,
  slug: 'scadenzario',
  scheme: 'scadenzario',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  android: {
    package: BASE_PACKAGE + variantSuffix[VARIANT].pkg,
    versionCode: 1,
    // Nessun backup automatico su Google Drive: i documenti restano solo sul dispositivo.
    allowBackup: false,
    blockedPermissions: BLOCKED_PERMISSIONS,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  ios: {
    // Fuori dallo scope attuale (solo Android), mantenuto per coerenza della configurazione.
    supportsTablet: false,
    bundleIdentifier: BASE_PACKAGE + variantSuffix[VARIANT].pkg,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    ['expo-sqlite', { useSQLCipher: true }],
    'expo-secure-store',
    'expo-localization',
    'expo-font',
    [
      'expo-image-picker',
      {
        // Galleria tramite Photo Picker di sistema: nessun permesso sui media.
        // Fotocamera: permesso chiesto solo quando l'utente sceglie "Scatta una foto".
        cameraPermission: 'Scadenzario usa la fotocamera per fotografare i tuoi documenti.',
        photosPermission: 'Scadenzario accede alle foto che scegli di allegare ai tuoi documenti.',
        microphonePermission: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 120,
        resizeMode: 'contain',
        backgroundColor: '#F7F7F8',
        dark: { image: './assets/splash-icon.png', backgroundColor: '#0E0F12' },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    variant: VARIANT,
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
