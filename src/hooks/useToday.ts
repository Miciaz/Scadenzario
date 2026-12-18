import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toISODate } from '@/domain/dates';
import type { ISODate } from '@/domain/models';

/**
 * Data di oggi (locale), aggiornata quando l'app torna in primo piano e allo scoccare
 * della mezzanotte: gli stati "scaduto/in scadenza" non restano fermi al giorno di apertura.
 */
export function useToday(): ISODate {
  const [today, setToday] = useState(() => toISODate(new Date()));

  useEffect(() => {
    const update = () => setToday(toISODate(new Date()));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    const timer = setTimeout(update, nextMidnight.getTime() - now.getTime());
    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [today]);

  return today;
}
