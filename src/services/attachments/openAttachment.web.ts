import { AppError } from '@/services/errors';

export async function openWithSystemViewer(): Promise<void> {
  throw new AppError('NOT_FOUND', 'Non disponibile sul web', { details: { reason: 'noViewer' } });
}
