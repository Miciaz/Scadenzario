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
