/**
 * Archivio dei file allegati nella cartella privata dell'app.
 * Interfaccia separata dall'implementazione Expo, così la logica dei documenti è testabile in Node.
 */
export interface AttachmentStorage {
  /** false sulle piattaforme senza file system (anteprima web). */
  readonly available: boolean;
  /**
   * Porta nella cartella privata un file scelto dall'utente (di norma una copia temporanea
   * nella cache dell'app, che viene spostata). Restituisce la dimensione salvata.
   */
  importFile(sourceUri: string, storedName: string): Promise<{ sizeBytes: number }>;
  /** Cancella definitivamente un file salvato. Non fallisce se il file non esiste già più. */
  remove(storedName: string): Promise<void>;
  /** Cancella una copia temporanea scelta dall'utente e poi scartata. */
  discardTemporary(sourceUri: string): Promise<void>;
  listStoredNames(): Promise<string[]>;
  uriFor(storedName: string): string;
}
