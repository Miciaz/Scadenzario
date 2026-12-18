// Setup comune ai test di interfaccia (progetto Jest "ui").
import i18n from '@/i18n';

// Il mock di expo-localization restituisce l'inglese: i test usano l'italiano, lingua di riferimento.
void i18n.changeLanguage('it');

// Il caricamento dei font è nativo: nei test si considerano già caricati.
// (Il mock predefinito mantiene uno stato tra un test e l'altro e può lasciare il layout vuoto.)
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// Calendario nativo di Android: i test decidono la data "scelta" tramite DateTimePickerAndroid.open.
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: () => null,
  DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
}));

// Allegati: archivio in memoria al posto del file system del dispositivo.
jest.mock('@/services/attachments/expoAttachmentStorage', () => ({
  expoAttachmentStorage: jest.requireActual('./memoryStorage').createMemoryStorage(),
}));

// Il mock nativo di expo-crypto non genera UUID: si usa quello di Node.
jest.mock('expo-crypto', () => ({
  ...jest.requireActual('expo-crypto'),
  randomUUID: () => jest.requireActual('node:crypto').randomUUID(),
}));
