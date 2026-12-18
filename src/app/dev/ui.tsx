import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  ListRow,
  Screen,
  SectionHeader,
  Skeleton,
  StatusBadge,
  Text,
  TextField,
  useToast,
} from '@/components/ui';
import { SummaryStats } from '@/features/dashboard/SummaryStats';
import type { UpcomingItem } from '@/features/dashboard/types';
import { UpcomingList } from '@/features/dashboard/UpcomingList';
import { useAppTheme } from '@/theme';

/** Dati di esempio solo per il catalogo: nessun dato reale. */
const SAMPLE_ITEMS: UpcomingItem[] = [
  { id: 's1', title: 'Assicurazione auto', subtitle: 'Veicoli · 3 gen 2027', icon: 'truck', status: 'expiring', statusLabel: 'Tra 16 giorni' },
  { id: 's2', title: 'Carta d’identità', subtitle: 'Identità personale · 2 dic 2026', icon: 'user', status: 'expired', statusLabel: 'Scaduta' },
  { id: 's3', title: 'Passaporto', subtitle: 'Identità personale · 14 ago 2031', icon: 'user', status: 'valid', statusLabel: 'Valido' },
  { id: 's4', title: 'Garanzia lavatrice', subtitle: 'Casa · nessuna scadenza', icon: 'home', status: 'noExpiry', statusLabel: 'Senza scadenza' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={title} />
      {children}
    </View>
  );
}

/** Catalogo dei componenti del design system. Disponibile solo nelle build di sviluppo. */
export default function DevCatalogScreen() {
  const { t } = useTranslation();
  const { spacing } = useAppTheme();
  const toast = useToast();
  const [dialog, setDialog] = useState(false);
  const [chip, setChip] = useState('all');

  return (
    <Screen
      title={t('dev.catalogTitle')}
      onBack={() => router.back()}
      backLabel={t('common.back')}
    >
      <View style={{ gap: spacing.xxl }}>
        <Section title="Tipografia">
          <Card style={{ gap: spacing.sm }}>
            <Text variant="display">Display</Text>
            <Text variant="title">Title</Text>
            <Text variant="headline">Headline</Text>
            <Text variant="body">Body — testo di paragrafo leggibile.</Text>
            <Text variant="callout" color="textSecondary">Callout secondario</Text>
            <Text variant="caption" color="textTertiary">Caption terziaria</Text>
            <Text variant="overline" color="textSecondary">Overline</Text>
          </Card>
        </Section>

        <Section title="Pulsanti">
          <View style={{ gap: spacing.sm }}>
            <Button label="Primario" icon="plus" />
            <Button label="Secondario" variant="secondary" />
            <Button label="Testo" variant="ghost" />
            <Button label="Elimina" variant="destructive" icon="trash-2" />
            <Button label="In caricamento" loading />
            <Button label="Disabilitato" disabled />
          </View>
        </Section>

        <Section title="Stati">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <StatusBadge status="expired" />
            <StatusBadge status="expiring" label="Tra 5 giorni" />
            <StatusBadge status="valid" />
            <StatusBadge status="noExpiry" />
          </View>
        </Section>

        <Section title="Filtri">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {['all', 'expiring', 'expired'].map((k) => (
              <Chip key={k} label={k === 'all' ? 'Tutti' : t(`status.${k as 'expiring' | 'expired'}`)} selected={chip === k} onPress={() => setChip(k)} />
            ))}
            <Chip label="Veicoli" icon="truck" />
          </View>
        </Section>

        <Section title="Campi">
          <Card style={{ gap: spacing.lg }}>
            <TextField label="Titolo" placeholder="Es. Patente B" />
            <TextField label="Data di scadenza" value="31/02/2027" error="Data non valida" />
            <TextField label="Note" multiline placeholder="Facoltative" helper="Visibili solo a te" />
          </Card>
        </Section>

        <Section title="Riepilogo">
          <SummaryStats expired={1} expiring={2} total={12} />
          <SummaryStats expired={0} expiring={0} total={0} loading />
        </Section>

        <Section title="Lista scadenze">
          <UpcomingList items={SAMPLE_ITEMS} />
          <UpcomingList items={[]} loading />
        </Section>

        <Section title="Righe e scheletri">
          <Card padding="none">
            <ListRow icon="bell" title="Promemoria" subtitle="30, 7 e 1 giorno prima" onPress={() => undefined} />
          </Card>
          <Card style={{ gap: spacing.sm }}>
            <Skeleton width="70%" />
            <Skeleton width="40%" height={12} />
          </Card>
        </Section>

        <Section title="Stato vuoto">
          <Card>
            <EmptyState icon="inbox" title={t('home.emptyTitle')} description={t('home.emptyDescription')} actionLabel={t('home.emptyAction')} onAction={() => undefined} />
          </Card>
        </Section>

        <Section title="Feedback">
          <View style={{ gap: spacing.sm }}>
            <Button label="Mostra conferma" variant="secondary" onPress={() => setDialog(true)} />
            <Button label="Mostra toast" variant="secondary" onPress={() => toast.show('Documento salvato', 'success')} />
          </View>
        </Section>
      </View>

      <ConfirmDialog
        visible={dialog}
        title="Eliminare il documento?"
        message="Verranno eliminati anche allegati e promemoria. L’operazione non si può annullare."
        confirmLabel={t('common.delete')}
        destructive
        onCancel={() => setDialog(false)}
        onConfirm={() => setDialog(false)}
      />
    </Screen>
  );
}
