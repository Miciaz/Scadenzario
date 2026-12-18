/**
 * Modello di dominio di Scadenzario.
 *
 * Le date di emissione e scadenza sono date di calendario locali ('YYYY-MM-DD'),
 * senza orario né fuso: così una scadenza "il 12 marzo" resta il 12 marzo
 * indipendentemente da fuso orario e ora legale.
 */

/** Data di calendario locale nel formato 'YYYY-MM-DD'. */
export type ISODate = string;
/** Istante UTC in formato ISO 8601, usato solo per audit (creazione/modifica). */
export type ISODateTime = string;

export type DocumentTypeKey =
  | 'id_card'
  | 'driving_license'
  | 'passport'
  | 'health_card'
  | 'car_insurance'
  | 'car_inspection'
  | 'car_tax'
  | 'bill'
  | 'subscription'
  | 'warranty'
  | 'custom';

export type SystemCategoryKey =
  | 'identity'
  | 'vehicles'
  | 'home'
  | 'finance'
  | 'health'
  | 'work'
  | 'subscriptions'
  | 'other';

export interface Recurrence {
  unit: 'month' | 'year';
  interval: number;
}

export interface DocumentRecord {
  id: string;
  title: string;
  typeKey: DocumentTypeKey;
  categoryId: string;
  holderId: string | null;
  issueDate: ISODate | null;
  /** null = documento solo in archivio, senza scadenza. */
  expiryDate: ISODate | null;
  recurrence: Recurrence | null;
  notes: string | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface Reminder {
  id: string;
  documentId: string;
  /** Giorni prima della scadenza; 0 = il giorno stesso. */
  offsetDays: number;
}

export type AttachmentKind = 'image' | 'pdf';

export interface Attachment {
  id: string;
  documentId: string;
  kind: AttachmentKind;
  /** Nome del file nella cartella privata dell'app (generato, non quello originale). */
  storedName: string;
  originalName: string | null;
  mimeType: string;
  sizeBytes: number;
  encrypted: boolean;
  createdAt: ISODateTime;
}

export interface Category {
  id: string;
  /** Valorizzato per le categorie predefinite: il nome si traduce con i18n. */
  systemKey: SystemCategoryKey | null;
  /** Valorizzato per le categorie personalizzate. */
  name: string | null;
  icon: string;
  color: string | null;
  sortOrder: number;
  isSystem: boolean;
}

export interface Holder {
  id: string;
  name: string;
  isSelf: boolean;
}

/** Stato calcolato, mai salvato. */
export type DocumentStatus = 'expired' | 'expiring' | 'valid' | 'noExpiry';

/** Documento con i dati collegati che servono a elenchi, ricerca e riepiloghi. */
export interface DocumentListItem extends DocumentRecord {
  holderName: string | null;
  /** Giorni prima della scadenza, in ordine decrescente. */
  reminderOffsets: number[];
  attachmentCount: number;
}

/** Documento completo, per il dettaglio e la modifica. */
export interface DocumentDetails extends DocumentListItem {
  attachments: Attachment[];
}
