import { File } from 'expo-file-system';

import { AppError } from '@/services/errors';

/**
 * Apre un PDF nel visualizzatore scelto dall'utente. Android concede all'app esterna
 * un accesso temporaneo in sola lettura a quel solo file (content URI), su richiesta esplicita.
 */
export async function openWithSystemViewer(uri: string, mimeType: string, title?: string): Promise<void> {
  const file = new File(uri);
  if (!(await file.canPreview({ mimeType }))) {
    throw new AppError('NOT_FOUND', 'Nessuna app per aprire il file', { details: { reason: 'noViewer' } });
  }
  await file.preview({ mimeType, title });
}
