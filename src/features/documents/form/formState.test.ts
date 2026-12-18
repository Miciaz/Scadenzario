import type { DocumentDetails } from '@/domain/models';

import { createInitialState, editInitialState, formReducer, isDirty, visibleAttachmentCount } from './formState';

const initial = createInitialState({ categoryId: 'cat_other', reminderOffsets: [7, 30, 1, 0] });

const passport = {
  type: 'setType' as const,
  typeKey: 'passport' as const,
  suggestedTitle: 'Passaporto',
  categoryId: 'cat_identity',
  reminderOffsets: [120, 60, 30],
};

describe('formReducer', () => {
  it('il tipo propone titolo, categoria e promemoria', () => {
    const s = formReducer(initial, passport);
    expect(s.draft).toMatchObject({
      typeKey: 'passport',
      title: 'Passaporto',
      categoryId: 'cat_identity',
      reminderOffsets: [120, 60, 30],
    });
  });

  it('non sovrascrive ciò che l’utente ha già modificato', () => {
    let s = formReducer(initial, { type: 'setTitle', value: 'Passaporto di Marco' });
    s = formReducer(s, { type: 'setCategory', categoryId: 'cat_work' });
    s = formReducer(s, { type: 'toggleReminder', offset: 15 });
    s = formReducer(s, passport);
    expect(s.draft).toMatchObject({
      typeKey: 'passport',
      title: 'Passaporto di Marco',
      categoryId: 'cat_work',
      reminderOffsets: [30, 15, 7, 1, 0],
    });
  });

  it('un titolo svuotato torna a seguire il tipo', () => {
    let s = formReducer(initial, { type: 'setTitle', value: 'x' });
    s = formReducer(s, { type: 'setTitle', value: '' });
    s = formReducer(s, passport);
    expect(s.draft.title).toBe('Passaporto');
  });

  it('attiva e disattiva i promemoria mantenendo l’ordine', () => {
    let s = formReducer(initial, { type: 'toggleReminder', offset: 7 });
    expect(s.draft.reminderOffsets).toEqual([30, 1, 0]);
    s = formReducer(s, { type: 'toggleReminder', offset: 90 });
    expect(s.draft.reminderOffsets).toEqual([90, 30, 1, 0]);
  });

  it('gestisce allegati nuovi e rimossi', () => {
    const doc = {
      id: 'd1', title: 'Polizza', typeKey: 'car_insurance', categoryId: 'cat_vehicles', holderId: null,
      holderName: null, issueDate: null, expiryDate: null, recurrence: null, notes: null,
      createdAt: '', updatedAt: '', reminderOffsets: [], attachmentCount: 1,
      attachments: [{ id: 'a1', documentId: 'd1', kind: 'pdf', storedName: 'a1.pdf', originalName: null, mimeType: 'application/pdf', sizeBytes: 1, encrypted: false, createdAt: '' }],
    } satisfies DocumentDetails;
    const start = editInitialState(doc, [30, 7]);
    // Senza scadenza: se l'utente ne aggiunge una, si propongono i promemoria predefiniti.
    expect(start.draft.reminderOffsets).toEqual([30, 7]);
    expect(start.draft.hasExpiry).toBe(false);

    let s = formReducer(start, { type: 'removeExisting', id: 'a1' });
    s = formReducer(s, { type: 'addPending', attachment: { key: 'p1', uri: 'file:///c/p1.jpg', name: null, mimeType: 'image/jpeg', sizeBytes: 1 } });
    expect(visibleAttachmentCount(s)).toBe(1);
    expect(isDirty(start, s)).toBe(true);
    s = formReducer(s, { type: 'removePending', key: 'p1' });
    expect(s.pending).toEqual([]);
  });
});

describe('isDirty', () => {
  it('ignora spazi e modifiche annullate', () => {
    let s = formReducer(initial, { type: 'setNotes', value: '   ' });
    expect(isDirty(initial, s)).toBe(false);
    s = formReducer(s, { type: 'setExpiryDate', value: '2027-01-01' });
    expect(isDirty(initial, s)).toBe(true);
    s = formReducer(s, { type: 'setExpiryDate', value: null });
    expect(isDirty(initial, s)).toBe(false);
  });
});
