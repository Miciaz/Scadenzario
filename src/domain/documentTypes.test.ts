import { SYSTEM_CATEGORIES } from './categories';
import {
  DOCUMENT_TYPES,
  getDocumentType,
  isDocumentTypeKey,
  normalizeReminderOffsets,
  suggestedReminderOffsets,
} from './documentTypes';

describe('documentTypes', () => {
  it('ogni tipo punta a una categoria di sistema esistente', () => {
    const keys = new Set(SYSTEM_CATEGORIES.map((c) => c.key));
    for (const type of DOCUMENT_TYPES) expect(keys.has(type.category)).toBe(true);
  });

  it('i promemoria proposti sono validi', () => {
    for (const type of DOCUMENT_TYPES) {
      if (type.reminderOffsets) {
        expect(normalizeReminderOffsets(type.reminderOffsets)).toEqual(type.reminderOffsets);
      }
    }
  });

  it('un tipo sconosciuto ricade su "custom"', () => {
    expect(isDocumentTypeKey('fishing_license')).toBe(false);
    expect(getDocumentType('fishing_license').key).toBe('custom');
  });

  it('usa i promemoria predefiniti per il tipo personalizzato', () => {
    expect(suggestedReminderOffsets('custom', [0, 30, 7])).toEqual([30, 7, 0]);
    expect(suggestedReminderOffsets('passport', [1])).toEqual([120, 60, 30]);
  });

  it('normalizza i promemoria', () => {
    expect(normalizeReminderOffsets([7, 30, 7, -1, 400, 1.5, 0])).toEqual([30, 7, 0]);
  });
});
