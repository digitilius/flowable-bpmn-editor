import type { ModuleDeclaration } from 'didi';

import { BUILT_IN_TRANSLATIONS, resolveLocaleConfig } from './translations.js';
import type { LocaleConfig } from '../types.js';

function createTranslateFunction(localeConfig?: LocaleConfig) {
  const { translations } = resolveLocaleConfig(localeConfig);

  return function customTranslate(
    template: string,
    replacements?: Record<string, string>
  ): string {
    let text = translations[template] ?? template;

    if (replacements) {
      for (const [key, value] of Object.entries(replacements)) {
        text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
      }
    }

    return text;
  };
}

/** Injects editor locale translations into bpmn-js / properties panel. */
export function createTranslateModule(localeConfig?: LocaleConfig): ModuleDeclaration {
  return {
    translate: ['value', createTranslateFunction(localeConfig)]
  };
}

export { BUILT_IN_TRANSLATIONS };