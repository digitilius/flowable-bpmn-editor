import { describe, expect, it } from 'vitest';

import { BUILT_IN_TRANSLATIONS, resolveLocaleConfig } from '../../src/locale/translations.js';

describe('locale', () => {
  it('resolves ru translations', () => {
    const { locale, translations } = resolveLocaleConfig('ru');
    expect(locale).toBe('ru');
    expect(translations.Assignment).toBe('Назначение');
    expect(translations.Documentation).toBe('Документация');
    expect(translations['Execution listeners']).toBe('Слушатели выполнения');
  });

  it('merges custom translations', () => {
    const { translations } = resolveLocaleConfig({
      locale: 'en',
      translations: { Custom: 'Value' }
    });
    expect(translations.Custom).toBe('Value');
    expect(translations.General).toBe('General');
  });

  it('covers core panel keys in ru', () => {
    const required = [
      'Process',
      'Task',
      'Form',
      'Localization',
      'General',
      'Documentation',
      'User Task',
      'Service Task',
      'No Issues',
      'Owner',
      'Directory assignment'
    ] as const;
    const ru = BUILT_IN_TRANSLATIONS.ru;
    for (const key of required) {
      expect(ru[key], key).toBeTruthy();
      expect(ru[key]).not.toBe(key);
    }
  });
});