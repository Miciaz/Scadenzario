import { useState } from 'react';

import { TextField } from '@/components/ui';
import { isValidISODate } from '@/domain/dates';

import type { DateFieldProps } from './DateField';

/** Anteprima web (solo sviluppo): inserimento testuale AAAA-MM-GG. */
export function DateField({ label, value, onChange, error, testID }: DateFieldProps) {
  const [text, setText] = useState(value ?? '');
  return (
    <TextField
      testID={testID}
      label={label}
      value={text}
      placeholder="AAAA-MM-GG"
      error={error}
      onChangeText={(v) => {
        setText(v);
        if (v === '') onChange(null);
        else if (isValidISODate(v)) onChange(v);
      }}
    />
  );
}
