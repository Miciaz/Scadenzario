import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, Chip, ChipRow, EmptyState, Icon, Screen, SearchField, Skeleton, Text } from '@/components/ui';
import {
  queryDocuments,
  type SortOrder,
  type StatusFilter,
} from '@/domain/documentQuery';
import { useDocumentsStore } from '@/stores/documentsStore';
import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

import { DocumentRow } from './DocumentRow';
import { categoryLabel } from './presentation';
import { useCategoryMap, useQueryContext } from './useDocumentContext';

const STATUS_FILTERS: { value: StatusFilter; label: 'documents.filterAll' | 'documents.filterExpiring' | 'documents.filterExpired' }[] = [
  { value: 'all', label: 'documents.filterAll' },
  { value: 'expiring', label: 'documents.filterExpiring' },
  { value: 'expired', label: 'documents.filterExpired' },
];

const SORT_CYCLE: SortOrder[] = ['expiry', 'title', 'recent'];
const SORT_LABEL = { expiry: 'documents.sortExpiry', title: 'documents.sortTitle', recent: 'documents.sortRecent' } as const;

const isStatus = (v: unknown): v is StatusFilter => v === 'all' || v === 'expiring' || v === 'expired';

const openDocument = (id: string) => router.push({ pathname: '/document/[id]', params: { id } });

/**
 * Archivio con ricerca, filtri e ordinamento.
 * Stato e categoria stanno nei parametri della route: la Home può aprire l'elenco già filtrato.
 */
export function DocumentListScreen() {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const items = useDocumentsStore((s) => s.items);
  const loaded = useDocumentsStore((s) => s.loaded);
  const categories = useDocumentsStore((s) => s.categories);
  const categoryMap = useCategoryMap();
  const context = useQueryContext();

  const params = useLocalSearchParams<{ status?: string; category?: string }>();
  const status: StatusFilter = isStatus(params.status) ? params.status : 'all';
  const categoryId = params.category && categoryMap.has(params.category) ? params.category : null;
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOrder>('expiry');
  // La ricerca filtra durante la digitazione senza bloccare la tastiera.
  const deferredSearch = useDeferredValue(search);

  const results = useMemo(
    () => queryDocuments(items, { search: deferredSearch, status, categoryId, sort }, context),
    [items, deferredSearch, status, categoryId, sort, context],
  );

  const usedCategories = useMemo(() => {
    const used = new Set(items.map((i) => i.categoryId));
    return categories.filter((c) => used.has(c.id) || c.id === categoryId);
  }, [items, categories, categoryId]);

  const setFilter = useCallback((next: { status?: StatusFilter; category?: string | null }) => {
    router.setParams({
      status: next.status ?? status,
      category: (next.category === undefined ? categoryId : next.category) ?? undefined,
    });
  }, [status, categoryId]);

  const filtersActive = status !== 'all' || categoryId !== null || search.trim() !== '';
  const resetFilters = () => {
    setSearch('');
    router.setParams({ status: 'all', category: undefined });
  };

  if (!loaded) {
    return (
      <Screen title={t('documents.title')}>
        <Card padding="none" accessibilityLabel={t('a11y.loading')}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.lg }}>
              <Skeleton width={40} height={40} radius={10} />
              <View style={{ flex: 1, gap: spacing.sm }}>
                <Skeleton width="60%" height={14} />
                <Skeleton width="35%" height={12} />
              </View>
            </View>
          ))}
        </Card>
      </Screen>
    );
  }

  if (items.length === 0) {
    return (
      <Screen title={t('documents.title')}>
        <Card>
          <EmptyState
            icon="folder"
            title={t('documents.emptyTitle')}
            description={t('documents.emptyDescription')}
            actionLabel={t('documents.emptyAction')}
            onAction={() => router.push('/document/new')}
          />
        </Card>
      </Screen>
    );
  }

  const nextSort = SORT_CYCLE[(SORT_CYCLE.indexOf(sort) + 1) % SORT_CYCLE.length] as SortOrder;

  return (
    <Screen title={t('documents.title')}>
      <View style={{ gap: spacing.sm }}>
        <SearchField
          testID="documents-search"
          value={search}
          onChangeText={setSearch}
          placeholder={t('documents.searchPlaceholder')}
          accessibilityLabel={t('documents.searchLabel')}
          clearLabel={t('documents.clearSearch')}
        />

        <ChipRow>
          {STATUS_FILTERS.map((f) => (
            <Chip key={f.value} label={t(f.label)} selected={status === f.value} onPress={() => setFilter({ status: f.value })} />
          ))}
        </ChipRow>

        {usedCategories.length > 1 ? (
          <ChipRow>
            <Chip label={t('documents.allCategories')} selected={categoryId === null} onPress={() => setFilter({ category: null })} />
            {usedCategories.map((c) => (
              <Chip
                key={c.id}
                label={categoryLabel(t, c)}
                selected={categoryId === c.id}
                onPress={() => setFilter({ category: categoryId === c.id ? null : c.id })}
              />
            ))}
          </ChipRow>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs }}>
          <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
            {t('documents.results', { count: results.length })}
          </Text>
          <Pressable
            onPress={() => setSort(nextSort)}
            accessibilityRole="button"
            accessibilityHint={t('documents.sortHint')}
            testID="documents-sort"
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: MIN_TOUCH_SIZE, paddingLeft: spacing.md }}
          >
            <Icon name="bar-chart-2" size={14} color="textSecondary" />
            <Text variant="label" color="textSecondary">
              {t('documents.sortLabel', { order: t(SORT_LABEL[sort]) })}
            </Text>
          </Pressable>
        </View>

        {results.length === 0 ? (
          <Card>
            <EmptyState
              compact
              icon="search"
              title={t('documents.noResultsTitle')}
              description={t('documents.noResultsDescription')}
              actionLabel={filtersActive ? t('documents.resetFilters') : undefined}
              onAction={filtersActive ? resetFilters : undefined}
              actionIcon="rotate-ccw"
            />
          </Card>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.border,
              overflow: 'hidden',
            }}
          >
            {results.map((item, i) => (
              <View
                key={item.id}
                style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}
              >
                <DocumentRow item={item} category={categoryMap.get(item.categoryId)} context={context} onPress={openDocument} />
              </View>
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}
