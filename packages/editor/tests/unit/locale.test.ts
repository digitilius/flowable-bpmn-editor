import { describe, expect, it } from 'vitest';

import { resolveLocaleConfig } from '../../src/locale/translations.js';

describe('locale', () => {
  it('resolves ru translations', () => {
    const { locale, translations } = resolveLocaleConfig('ru');
    expect(locale).toBe('ru');
    expect(translations.Assignment).toBe('Назначение');
  });

  it('merges custom translations', () => {
    const { translations } = resolveLocaleConfig({
      locale: 'en',
      translations: { Custom: 'Value' }
    });
    expect(translations.Custom).toBe('Value');
    expect(translations.General).toBe('General');
  });
});