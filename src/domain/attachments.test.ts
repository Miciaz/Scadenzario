import { attachmentFormat, formatFileSize, resolveMimeType, storedNameFor } from './attachments';

describe('attachments', () => {
  it('risolve il tipo MIME dal valore dichiarato o dall’estensione', () => {
    expect(resolveMimeType('image/jpeg', 'x.bin')).toBe('image/jpeg');
    expect(resolveMimeType('IMAGE/PNG; charset=binary', null)).toBe('image/png');
    expect(resolveMimeType(null, 'Scansione.PDF')).toBe('application/pdf');
    expect(resolveMimeType('application/octet-stream', 'foto.jpeg')).toBe('image/jpeg');
    expect(resolveMimeType('application/zip', 'a.zip')).toBeNull();
    expect(resolveMimeType(undefined, undefined)).toBeNull();
  });

  it('assegna tipo ed estensione', () => {
    expect(attachmentFormat('application/pdf')).toEqual({ ext: 'pdf', kind: 'pdf' });
    expect(attachmentFormat('image/heic')).toEqual({ ext: 'heic', kind: 'image' });
    expect(attachmentFormat('text/plain')).toBeNull();
  });

  it('genera nomi senza dati dell’utente', () => {
    expect(storedNameFor('abc', 'image/jpeg')).toBe('abc.jpg');
    expect(() => storedNameFor('abc', 'text/plain')).toThrow(RangeError);
  });

  it('formatta le dimensioni', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1,5 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatFileSize(1536, 'en')).toBe('1.5 KB');
  });
});
