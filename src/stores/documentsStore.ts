import { create } from 'zustand';

import type { Category, DocumentListItem } from '@/domain/models';
import type { DocumentInput } from '@/domain/validation';
import type {
  AttachmentChanges,
  DocumentService,
  PendingAttachment,
  SaveResult,
} from '@/services/documents/DocumentService';
import { documentAllowance } from '@/services/entitlements';
import { AppError } from '@/services/errors';

interface DocumentsState {
  items: DocumentListItem[];
  categories: Category[];
  holderNames: string[];
  loaded: boolean;
  service: DocumentService | null;
  hydrate(service: DocumentService): Promise<void>;
  refresh(): Promise<void>;
  create(input: DocumentInput, attachments?: PendingAttachment[]): Promise<SaveResult>;
  update(id: string, input: DocumentInput, changes?: AttachmentChanges): Promise<SaveResult>;
  remove(id: string): Promise<void>;
}

/**
 * Elenco dei documenti in memoria: poche centinaia di righe al massimo, quindi ricerca e filtri
 * si fanno sul client (funzioni pure di domain/documentQuery) e la Home si aggiorna subito.
 * Il database resta la fonte di verità: dopo ogni scrittura l'elenco viene riletto.
 */
export const useDocumentsStore = create<DocumentsState>((set, get) => {
  function requireService(): DocumentService {
    const { service } = get();
    if (!service) throw new Error('Archivio documenti non inizializzato');
    return service;
  }

  async function reload(service: DocumentService) {
    const [items, holderNames] = await Promise.all([service.list(), service.listHolderNames()]);
    set({ items, holderNames });
  }

  return {
    items: [],
    categories: [],
    holderNames: [],
    loaded: false,
    service: null,

    async hydrate(service) {
      const [items, categories, holderNames] = await Promise.all([
        service.list(),
        service.listCategories(),
        service.listHolderNames(),
      ]);
      set({ service, items, categories, holderNames, loaded: true });
    },

    async refresh() {
      await reload(requireService());
    },

    async create(input, attachments) {
      const service = requireService();
      if (!documentAllowance(await service.count()).allowed) {
        throw new AppError('LIMIT_REACHED', 'Limite documenti del piano gratuito raggiunto');
      }
      const result = await service.create(input, attachments);
      await reload(service);
      return result;
    },

    async update(id, input, changes) {
      const service = requireService();
      const result = await service.update(id, input, changes);
      await reload(service);
      return result;
    },

    async remove(id) {
      const service = requireService();
      await service.remove(id);
      await reload(service);
    },
  };
});
