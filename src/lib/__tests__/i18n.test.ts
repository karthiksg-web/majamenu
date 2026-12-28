import { describe, expect, it } from 'vitest';
import { getAvailableLanguages, getLocalizedField } from '@/lib/i18n';

describe('i18n helpers', () => {
  it('returns translated text when available and falls back to base language otherwise', () => {
    const dish = {
      name: 'Masala Dosa',
      description: 'Crispy rice crepe',
      translations: {
        kn: { name: 'ಮಸಾಲೆ ದೋಸೆ' },
        hi: { name: 'मसाला डोसा', description: 'कुरकुरा चावल का डोसा' },
      },
    };

    expect(getLocalizedField(dish, 'en', 'name', 'en')).toBe('Masala Dosa');
    expect(getLocalizedField(dish, 'kn', 'name', 'en')).toBe('ಮಸಾಲೆ ದೋಸೆ');
    // Missing Kannada description gracefully falls back to English
    expect(getLocalizedField(dish, 'kn', 'description', 'en')).toBe('Crispy rice crepe');
    expect(getLocalizedField(dish, 'hi', 'description', 'en')).toBe('कुरकुरा चावल का डोसा');
  });

  it('detects only languages with non-empty translations', () => {
    const langs = getAvailableLanguages(
      { language: 'en' },
      [{ translations: { kn: { name: 'ತಿಂಡಿ' } } }],
      [{ translations: { hi: { name: 'इडली' }, ta: { name: '   ' } } }]
    );

    expect(langs.map((l) => l.code)).toEqual(['en', 'kn', 'hi']);
  });
});
