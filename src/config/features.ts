/**
 * Flag delle funzionalità e limiti del piano gratuito.
 * Il controllo effettivo passa sempre da EntitlementService, mai da qui direttamente.
 */
export const FREE_PLAN_DOCUMENT_LIMIT = 10;

export const featureFlags = {
  /** Applicazione del limite documenti del piano gratuito: disattivata nell'MVP. */
  enforcePlanLimits: false,
  ocr: false,
  cloudSync: false,
  familySharing: false,
  advancedExport: false,
} as const;

export type FeatureFlag = keyof typeof featureFlags;
