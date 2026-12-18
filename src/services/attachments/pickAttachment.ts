import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { resolveMimeType } from '@/domain/attachments';
import { AppError } from '@/services/errors';

import type { PendingAttachment } from '../documents/DocumentService';

export type AttachmentSource = 'camera' | 'gallery' | 'pdf';

/** Compressione JPEG: una scansione resta leggibile occupando molto meno spazio. */
const IMAGE_QUALITY = 0.8;

let counter = 0;
const localKey = () => `pending-${Date.now()}-${++counter}`;

function toPending(asset: {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
  size?: number | null;
}): PendingAttachment {
  const mimeType = resolveMimeType(asset.mimeType, asset.name ?? asset.uri);
  if (!mimeType) throw new AppError('VALIDATION', 'Formato non supportato', { details: { reason: 'format' } });
  return {
    key: localKey(),
    uri: asset.uri,
    name: asset.name ?? null,
    mimeType,
    sizeBytes: asset.size ?? null,
  };
}

/**
 * Apre il selettore richiesto. Restituisce null se l'utente annulla.
 * - Galleria: Photo Picker di sistema, nessun permesso di lettura dei media richiesto.
 * - PDF: selettore documenti di sistema (SAF), il file viene copiato nella cache privata.
 * - Fotocamera: unico caso che richiede un permesso, chiesto solo al momento dell'uso.
 * I dati EXIF (inclusa la posizione) non vengono letti.
 */
export async function pickAttachment(source: AttachmentSource): Promise<PendingAttachment | null> {
  if (source === 'pdf') {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    return toPending({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType, size: asset.size });
  }

  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new AppError('PERMISSION_DENIED', 'Permesso fotocamera negato', {
        details: { canAskAgain: permission.canAskAgain },
      });
    }
  }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: IMAGE_QUALITY, exif: false };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  return toPending({ uri: asset.uri, name: asset.fileName, mimeType: asset.mimeType, size: asset.fileSize });
}
