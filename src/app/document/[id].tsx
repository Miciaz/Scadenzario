import { useLocalSearchParams } from 'expo-router';

import { DocumentDetailScreen } from '@/features/documents/DocumentDetailScreen';

export default function DocumentDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DocumentDetailScreen id={id} />;
}
