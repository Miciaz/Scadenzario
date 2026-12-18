import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppThemeProvider } from '@/theme';

import { Button } from './Button';
import { Chip } from './Chip';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { IconButton } from './IconButton';
import { StatusBadge } from './StatusBadge';
import { TextField } from './TextField';

const wrap = (ui: React.ReactElement) => render(<AppThemeProvider>{ui}</AppThemeProvider>);

describe('Button', () => {
  it('invoca onPress', async () => {
    const onPress = jest.fn();
    await wrap(<Button label="Salva" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('non invoca onPress se disabilitato o in caricamento', async () => {
    const onPress = jest.fn();
    await wrap(
      <>
        <Button label="A" disabled onPress={onPress} />
        <Button label="B" loading onPress={onPress} />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'A' }));
    await fireEvent.press(screen.getByRole('button', { name: 'B' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'A' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'B' })).toBeBusy();
  });
});

describe('StatusBadge', () => {
  it.each([
    ['expired', 'Scaduto'],
    ['expiring', 'In scadenza'],
    ['valid', 'Valido'],
    ['noExpiry', 'Senza scadenza'],
  ] as const)('stato %s mostra testo e nome accessibile', async (status, text) => {
    await wrap(<StatusBadge status={status} />);
    expect(screen.getByText(text)).toBeVisible();
    expect(screen.getByLabelText(`Stato: ${text}`)).toBeVisible();
  });

  it('usa l’etichetta personalizzata', async () => {
    await wrap(<StatusBadge status="expiring" label="Tra 3 giorni" />);
    expect(screen.getByLabelText('Stato: Tra 3 giorni')).toBeVisible();
  });
});

describe('Chip', () => {
  it('espone lo stato selezionato', async () => {
    await wrap(<Chip label="Scaduti" selected />);
    expect(screen.getByRole('button', { name: 'Scaduti' })).toBeSelected();
  });
});

describe('IconButton', () => {
  it('ha un nome accessibile', async () => {
    await wrap(<IconButton icon="x" accessibilityLabel="Chiudi" />);
    expect(screen.getByRole('button', { name: 'Chiudi' })).toBeVisible();
  });
});

describe('TextField', () => {
  it('collega etichetta e messaggio di errore', async () => {
    await wrap(<TextField label="Titolo" error="Campo obbligatorio" value="" />);
    expect(screen.getByLabelText('Titolo')).toBeVisible();
    expect(screen.getByText('Campo obbligatorio')).toBeVisible();
  });
});

describe('EmptyState', () => {
  it('mostra l’azione solo se ha un gestore', async () => {
    const onAction = jest.fn();
    await wrap(<EmptyState icon="inbox" title="Vuoto" actionLabel="Aggiungi" onAction={onAction} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Aggiungi' }));
    expect(onAction).toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('chiama conferma e annulla', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await wrap(
      <ConfirmDialog
        visible
        title="Eliminare?"
        message="Operazione irreversibile"
        confirmLabel="Elimina"
        destructive
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText('Eliminare?')).toBeVisible();
    await fireEvent.press(screen.getByRole('button', { name: 'Elimina' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Annulla' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('non mostra nulla se non visibile', async () => {
    await wrap(
      <ConfirmDialog visible={false} title="Eliminare?" confirmLabel="Elimina" onConfirm={jest.fn()} onCancel={jest.fn()} />,
    );
    expect(screen.queryByText('Eliminare?')).toBeNull();
  });
});
