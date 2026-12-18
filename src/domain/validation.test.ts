import { validateDocumentDraft, type DocumentDraft } from './validation';

const base: DocumentDraft = {
  title: '  Carta   d’identità ',
  typeKey: 'id_card',
  categoryId: 'cat_identity',
  holderName: '',
  issueDate: '2021-03-10',
  hasExpiry: true,
  expiryDate: '2031-03-10',
  notes: '  ',
  reminderOffsets: [7, 90, 30],
};

describe('validateDocumentDraft', () => {
  it('normalizza un documento valido', () => {
    const result = validateDocumentDraft(base);
    expect(result).toEqual({
      ok: true,
      value: {
        title: 'Carta d’identità',
        typeKey: 'id_card',
        categoryId: 'cat_identity',
        holderName: null,
        issueDate: '2021-03-10',
        expiryDate: '2031-03-10',
        notes: null,
        reminderOffsets: [90, 30, 7],
      },
    });
  });

  it('richiede titolo, categoria e scadenza', () => {
    const result = validateDocumentDraft({ ...base, title: ' ', categoryId: null, expiryDate: null });
    expect(result).toEqual({
      ok: false,
      errors: { title: 'required', categoryId: 'required', expiryDate: 'required' },
    });
  });

  it('senza scadenza ignora data e promemoria', () => {
    const result = validateDocumentDraft({ ...base, hasExpiry: false, expiryDate: '2020-01-01' });
    expect(result.ok && result.value).toMatchObject({ expiryDate: null, reminderOffsets: [] });
  });

  it('la scadenza non può precedere l’emissione (lo stesso giorno sì)', () => {
    expect(validateDocumentDraft({ ...base, expiryDate: '2021-03-09' })).toEqual({
      ok: false,
      errors: { expiryDate: 'beforeIssue' },
    });
    expect(validateDocumentDraft({ ...base, expiryDate: '2021-03-10' }).ok).toBe(true);
  });

  it('accetta una scadenza già passata (documento da rinnovare)', () => {
    expect(validateDocumentDraft({ ...base, issueDate: null, expiryDate: '2020-01-01' }).ok).toBe(true);
  });

  it('rifiuta date inesistenti', () => {
    const result = validateDocumentDraft({ ...base, issueDate: '2027-02-29', expiryDate: '2027-02-30' });
    expect(result).toEqual({ ok: false, errors: { issueDate: 'invalid', expiryDate: 'invalid' } });
  });

  it('controlla le lunghezze e mantiene gli a capo nelle note', () => {
    expect(validateDocumentDraft({ ...base, title: 'x'.repeat(81) })).toMatchObject({
      ok: false,
      errors: { title: 'tooLong' },
    });
    const ok = validateDocumentDraft({ ...base, notes: ' riga 1\r\n\n\n\nriga 2 ', holderName: ' Marco  Rossi ' });
    expect(ok.ok && ok.value).toMatchObject({ notes: 'riga 1\n\nriga 2', holderName: 'Marco Rossi' });
  });

  it('rifiuta promemoria fuori intervallo, elimina i duplicati', () => {
    expect(validateDocumentDraft({ ...base, reminderOffsets: [400] })).toMatchObject({
      errors: { reminderOffsets: 'invalid' },
    });
    const deduped = validateDocumentDraft({ ...base, reminderOffsets: [7, 7] });
    expect(deduped.ok && deduped.value.reminderOffsets).toEqual([7]);
    expect(
      validateDocumentDraft({ ...base, reminderOffsets: [0, 1, 2, 3, 4, 5, 6, 7, 8] }),
    ).toMatchObject({ errors: { reminderOffsets: 'tooMany' } });
  });

  it('accetta l’assenza di promemoria', () => {
    expect(validateDocumentDraft({ ...base, reminderOffsets: [] }).ok).toBe(true);
  });
});
