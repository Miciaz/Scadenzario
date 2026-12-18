import { FREE_PLAN_DOCUMENT_LIMIT, featureFlags } from '@/config/features';

export type Plan = 'free' | 'premium';

export interface DocumentAllowance {
  allowed: boolean;
  /** null = illimitato. */
  limit: number | null;
  remaining: number | null;
}

/**
 * Punto unico in cui si decide cosa può fare l'utente con il suo piano.
 * Oggi esiste solo il piano gratuito e il limite non è applicato (featureFlags.enforcePlanLimits);
 * quando arriveranno gli acquisti, cambierà solo da dove proviene `plan`.
 */
export function documentAllowance(
  currentCount: number,
  plan: Plan = 'free',
  enforce: boolean = featureFlags.enforcePlanLimits,
): DocumentAllowance {
  if (plan === 'premium' || !enforce) return { allowed: true, limit: null, remaining: null };
  const remaining = Math.max(0, FREE_PLAN_DOCUMENT_LIMIT - currentCount);
  return { allowed: remaining > 0, limit: FREE_PLAN_DOCUMENT_LIMIT, remaining };
}
