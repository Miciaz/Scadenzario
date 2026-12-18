export type GreetingKey = 'morning' | 'afternoon' | 'evening';

/** Saluto in base all'ora locale: 5–12 mattina, 12–18 pomeriggio, altrimenti sera. */
export function greetingKeyFor(date: Date): GreetingKey {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}
