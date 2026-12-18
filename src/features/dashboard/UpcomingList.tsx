import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Skeleton } from '@/components/ui';
import type { DocumentListItem } from '@/domain/models';
import type { QueryContext } from '@/domain/documentQuery';
import { DocumentRow } from '@/features/documents/DocumentRow';
import { useCategoryMap } from '@/features/documents/useDocumentContext';
import { useAppTheme } from '@/theme';

interface Props {
  items: DocumentListItem[];
  context: QueryContext;
  loading?: boolean;
  /** Ci sono documenti, ma nessuno con scadenza. */
  hasDocuments?: boolean;
}

function SkeletonRow() {
  const { spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg }}>
      <Skeleton width={40} height={40} radius={10} />
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={12} />
      </View>
    </View>
  );
}

const openDocument = (id: string) => router.push({ pathname: '/document/[id]', params: { id } });

export function UpcomingList({ items, context, loading, hasDocuments }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const categories = useCategoryMap();

  if (loading) {
    return (
      <Card padding="none" accessibilityLabel={t('a11y.loading')}>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        {hasDocuments ? (
          <EmptyState compact icon="check-circle" title={t('home.noUpcomingTitle')} description={t('home.noUpcomingDescription')} />
        ) : (
          <EmptyState
            compact
            icon="inbox"
            title={t('home.emptyTitle')}
            description={t('home.emptyDescription')}
            actionLabel={t('home.emptyAction')}
            onAction={() => router.push('/document/new')}
          />
        )}
      </Card>
    );
  }

  return (
    <Card padding="none" style={{ overflow: 'hidden' }}>
      {items.map((item, i) => (
        <View
          key={item.id}
          style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}
        >
          <DocumentRow item={item} category={categories.get(item.categoryId)} context={context} onPress={openDocument} />
        </View>
      ))}
    </Card>
  );
}
