import type { Category, LocalizedText, Menu, MenuItem } from '@/types';

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
];

export const COMMON_ALLERGENS = ['Dairy', 'Nuts', 'Gluten', 'Soy', 'Egg', 'Shellfish'] as const;

export function getLocalizedField(
  entity: { name: string; description: string; translations?: Record<string, LocalizedText> },
  langCode: string,
  field: 'name' | 'description',
  baseLanguage = 'en'
): string {
  if (!langCode || langCode === baseLanguage) {
    return entity[field];
  }
  const translated = entity.translations?.[langCode]?.[field]?.trim();
  return translated && translated.length > 0 ? translated : entity[field];
}

export function getAvailableLanguages(
  menu: Pick<Menu, 'language' | 'translations'>,
  categories: Pick<Category, 'translations'>[],
  items: Pick<MenuItem, 'translations'>[]
): LanguageOption[] {
  const baseLang = menu.language || 'en';
  const codes = new Set<string>([baseLang]);

  const scan = (translations?: Record<string, LocalizedText>) => {
    if (!translations) return;
    Object.entries(translations).forEach(([code, value]) => {
      if ((value?.name && value.name.trim()) || (value?.description && value.description.trim())) {
        codes.add(code);
      }
    });
  };

  scan(menu.translations);
  categories.forEach((c) => scan(c.translations));
  items.forEach((i) => scan(i.translations));

  return Array.from(codes).map((code) => {
    const known = LANGUAGE_OPTIONS.find((l) => l.code === code);
    return known ?? { code, label: code.toUpperCase(), nativeLabel: code.toUpperCase() };
  });
}
