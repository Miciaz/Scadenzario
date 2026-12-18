import { useLocalSearchParams } from 'expo-router';

import { DocumentFormScreen } from '@/features/documents/form/DocumentFormScreen';

export default function EditDocumentRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DocumentFormScreen documentId={id} />;
}
