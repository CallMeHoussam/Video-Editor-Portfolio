import { Locale, LocalizedList, LocalizedString } from '@/types/portfolio';

export function pickByLocale(
  locale: Locale,
  copy: { en: string; fr: string; ar: string }
): string {
  if (locale === 'ar') return copy.ar;
  if (locale === 'fr') return copy.fr;
  return copy.en;
}

export function getLocalizedText(
  field: LocalizedString | string | undefined,
  locale: Locale,
  fallback = ''
): string {
  if (!field) return fallback;
  if (typeof field === 'string') return field;
  if (locale === 'ar' && field.ar?.trim()) return field.ar;
  if (locale === 'fr' && field.fr?.trim()) return field.fr;
  return field.en?.trim() || field.fr?.trim() || field.ar?.trim() || fallback;
}

export function getLocalizedList(
  field: LocalizedList | undefined,
  locale: Locale
): string[] {
  if (!field) return [];
  if (locale === 'ar' && Array.isArray(field.ar) && field.ar.length > 0) return field.ar;
  if (locale === 'fr' && Array.isArray(field.fr) && field.fr.length > 0) return field.fr;
  return field.en || field.fr || field.ar || [];
}
