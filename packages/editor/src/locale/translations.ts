import type { Locale } from '../types.js';

const en: Record<string, string> = {
  'Create {type}': 'Create {type}',
  'Append {type}': 'Append {type}',
  'Remove': 'Remove',
  'Activate the hand tool': 'Activate the hand tool',
  'Activate the lasso tool': 'Activate the lasso tool',
  'Activate the create/remove space tool': 'Activate the create/remove space tool',
  'Activate the global connect tool': 'Activate the global connect tool',
  'Create StartEvent': 'Create StartEvent',
  'Create EndEvent': 'Create EndEvent',
  'Assignment': 'Assignment',
  'General': 'General',
  'Executable process must have a start event': 'Executable process must have a start event',
  'Process has no end event': 'Process has no end event',
  'Element has no id': 'Element has no id',
  'Element has no name': 'Element has no name',
  'Service task has no implementation': 'Service task has no implementation',
  'User task has no assignee or candidates': 'User task has no assignee or candidates',
  'External worker task has no topic': 'External worker task has no topic'
};

const ru: Record<string, string> = {
  'Create {type}': 'Создать {type}',
  'Append {type}': 'Добавить {type}',
  'Remove': 'Удалить',
  'Activate the hand tool': 'Инструмент «Рука»',
  'Activate the lasso tool': 'Инструмент «Лассо»',
  'Activate the create/remove space tool': 'Инструмент «Пространство»',
  'Activate the global connect tool': 'Инструмент «Связь»',
  'Create StartEvent': 'Создать стартовое событие',
  'Create EndEvent': 'Создать конечное событие',
  'Assignment': 'Назначение',
  'General': 'Общие',
  'Executable process must have a start event':
    'Исполняемый процесс должен содержать стартовое событие',
  'Process has no end event': 'У процесса нет конечного события',
  'Element has no id': 'У элемента нет идентификатора',
  'Element has no name': 'У элемента нет имени',
  'Service task has no implementation': 'У сервисной задачи нет реализации',
  'User task has no assignee or candidates':
    'У пользовательской задачи нет исполнителя или кандидатов',
  'External worker task has no topic': 'У внешней задачи нет темы (topic)'
};

export const BUILT_IN_TRANSLATIONS: Record<Locale, Record<string, string>> = {
  en,
  ru
};

export function resolveLocaleConfig(locale?: import('../types.js').LocaleConfig): {
  locale: Locale;
  translations: Record<string, string>;
} {
  if (!locale) {
    return { locale: 'en', translations: { ...en } };
  }
  if (typeof locale === 'string') {
    return {
      locale,
      translations: { ...BUILT_IN_TRANSLATIONS[locale] }
    };
  }
  const base = locale.locale ?? 'en';
  return {
    locale: base,
    translations: {
      ...BUILT_IN_TRANSLATIONS[base],
      ...locale.translations
    }
  };
}