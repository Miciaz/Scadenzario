/**
 * Testi in italiano: lingua di riferimento.
 * La struttura di questo oggetto definisce il tipo `Translation`:
 * ogni altra lingua deve avere esattamente le stesse chiavi (controllato da TypeScript e dai test).
 */
export const it = {
  common: {
    appName: 'Scadenzario',
    continue: 'Continua',
    skip: 'Salta',
    back: 'Indietro',
    cancel: 'Annulla',
    confirm: 'Conferma',
    save: 'Salva',
    delete: 'Elimina',
    close: 'Chiudi',
    retry: 'Riprova',
    loading: 'Caricamento…',
    comingSoon: 'In arrivo',
  },
  tabs: {
    home: 'Home',
    documents: 'Documenti',
    add: 'Aggiungi scadenza',
    calendar: 'Calendario',
    settings: 'Impostazioni',
  },
  greeting: {
    morning: 'Buongiorno',
    afternoon: 'Buon pomeriggio',
    evening: 'Buonasera',
    withName: '{{greeting}}, {{name}}',
  },
  home: {
    summaryTitle: 'Riepilogo',
    statExpired: 'Scaduti',
    statExpiring: 'Entro 30 giorni',
    statTotal: 'Totali',
    upcomingTitle: 'Prossime scadenze',
    seeAll: 'Vedi tutti',
    emptyTitle: 'Nessuna scadenza, per ora',
    emptyDescription:
      'Aggiungi il primo documento: ti avviseremo per tempo prima che scada.',
    emptyAction: 'Aggiungi documento',
    allClear_one: 'Tutto in ordine: {{count}} documento monitorato.',
    allClear_other: 'Tutto in ordine: {{count}} documenti monitorati.',
  },
  documents: {
    title: 'Documenti',
    emptyTitle: 'Il tuo archivio è vuoto',
    emptyDescription: 'Carta d’identità, patente, assicurazione: tieni tutto in un unico posto.',
    emptyAction: 'Aggiungi documento',
    newTitle: 'Nuovo documento',
    detailTitle: 'Dettaglio',
    placeholderPhase3: 'Il modulo di inserimento arriverà nella prossima fase.',
  },
  calendar: {
    title: 'Calendario',
    placeholder: 'Qui vedrai le scadenze distribuite nei giorni del mese.',
  },
  settings: {
    title: 'Impostazioni',
    sectionGeneral: 'Generale',
    sectionPrivacy: 'Privacy e dati',
    sectionAbout: 'Informazioni',
    name: 'Il tuo nome',
    nameUnset: 'Non impostato',
    theme: 'Aspetto',
    themeSystem: 'Automatico',
    themeLight: 'Chiaro',
    themeDark: 'Scuro',
    notifications: 'Promemoria',
    privacyInfo: 'I tuoi dati restano su questo dispositivo, cifrati.',
    version: 'Versione {{version}}',
    devCatalog: 'Catalogo componenti (sviluppo)',
    replayOnboarding: 'Rivedi l’introduzione',
  },
  onboarding: {
    step: 'Passo {{current}} di {{total}}',
    welcomeTitle: 'Tutte le tue scadenze, sotto controllo',
    welcomeBody:
      'Documenti, assicurazioni, revisioni, abbonamenti e garanzie: Scadenzario li tiene in ordine e ti avvisa prima che scadano.',
    privacyTitle: 'I tuoi dati restano tuoi',
    privacyBody:
      'Funziona senza registrazione e senza connessione. Tutto viene salvato solo su questo telefono, in un archivio cifrato.',
    privacyPoint1: 'Nessun account richiesto',
    privacyPoint2: 'Nessun dato inviato a server esterni',
    privacyPoint3: 'Archivio cifrato sul dispositivo',
    nameTitle: 'Come ti chiami?',
    nameBody: 'Facoltativo: serve solo per salutarti nella schermata principale.',
    nameLabel: 'Nome',
    namePlaceholder: 'Es. Giulia',
    start: 'Inizia',
  },
  status: {
    expired: 'Scaduto',
    expiring: 'In scadenza',
    valid: 'Valido',
    noExpiry: 'Senza scadenza',
  },
  categories: {
    identity: 'Identità personale',
    vehicles: 'Veicoli',
    home: 'Casa',
    finance: 'Finanze',
    health: 'Salute',
    work: 'Lavoro',
    subscriptions: 'Abbonamenti',
    other: 'Altro',
  },
  errors: {
    genericTitle: 'Qualcosa è andato storto',
    genericBody: 'Si è verificato un errore imprevisto. Riprova; se il problema persiste, riavvia l’app.',
    dbOpenTitle: 'Impossibile aprire l’archivio',
    dbOpenBody:
      'L’archivio cifrato non è accessibile. I dati non sono stati modificati. Riavvia l’app; se il problema persiste, contatta l’assistenza.',
    storageKey: 'La chiave di cifratura non è disponibile.',
    notFound: 'Elemento non trovato.',
    validation: 'Controlla i dati inseriti.',
    unknown: 'Errore imprevisto.',
    saveFailed: 'Salvataggio non riuscito. Riprova.',
  },
  a11y: {
    addButton: 'Aggiungi una nuova scadenza',
    closeDialog: 'Chiudi finestra',
    loading: 'Caricamento in corso',
    statusBadge: 'Stato: {{status}}',
  },
  dev: {
    catalogTitle: 'Catalogo componenti',
    sample: 'Esempio',
  },
};

type DeepStringRecord<T> = { [K in keyof T]: T[K] extends string ? string : DeepStringRecord<T[K]> };
export type Translation = DeepStringRecord<typeof it>;
