import type { Locale } from '../types.js';

import panelRu from './panel.ru.json';

const en: Record<string, string> = {
  'Create {type}': 'Create {type}',
  'Append {type}': 'Append {type}',
  Remove: 'Remove',
  'Activate the hand tool': 'Activate the hand tool',
  'Activate the lasso tool': 'Activate the lasso tool',
  'Activate the create/remove space tool': 'Activate the create/remove space tool',
  'Activate the global connect tool': 'Activate the global connect tool',
  'Create StartEvent': 'Create StartEvent',
  'Create EndEvent': 'Create EndEvent',
  Assignment: 'Assignment',
  General: 'General',
  'Executable process must have a start event': 'Executable process must have a start event',
  'Process has no end event': 'Process has no end event',
  'Process has no id': 'Process has no id',
  'Element has no id': 'Element has no id',
  'Element has no name': 'Element has no name',
  'Service task has no implementation': 'Service task has no implementation',
  'User task has no assignee or candidates': 'User task has no assignee or candidates',
  'External worker task has no topic': 'External worker task has no topic',
  'Call activity has no called element': 'Call activity has no called element',
  'Multi-instance collection or element variable must be set on multiInstanceLoopCharacteristics, not on the activity itself':
    'Multi-instance collection or element variable must be set on multiInstanceLoopCharacteristics, not on the activity itself',
  'Sequence flow has a missing or invalid source':
    'Sequence flow has a missing or invalid source',
  'Sequence flow has a missing or invalid target':
    'Sequence flow has a missing or invalid target',
  'Failed to import BPMN XML': 'Failed to import BPMN XML',
  'Activiti namespace detected in XML; attributes will be migrated to Flowable on import':
    'Activiti namespace detected in XML; attributes will be migrated to Flowable on import',
  'Import produced a warning': 'Import produced a warning',
  'No issues': 'No issues',
  'Execution listeners': 'Execution listeners',
  'Task listeners': 'Task listeners',
  Localization: 'Localization',
  Documentation: 'Documentation',
  Process: 'Process',
  Form: 'Form',
  Task: 'Task'
};

const ru: Record<string, string> = {
  ...panelRu,
  'Create {type}': 'Создать {type}',
  'Append {type}': 'Добавить {type}',
  Remove: 'Удалить',
  'Activate the hand tool': 'Инструмент «Рука»',
  'Activate the lasso tool': 'Инструмент «Лассо»',
  'Activate the create/remove space tool': 'Инструмент «Пространство»',
  'Activate the global connect tool': 'Инструмент «Связь»',
  'Create StartEvent': 'Создать стартовое событие',
  'Create EndEvent': 'Создать конечное событие',
  Assignment: 'Назначение',
  General: 'Общие',
  'Executable process must have a start event':
    'Исполняемый процесс должен содержать стартовое событие',
  'Process has no end event': 'У процесса нет конечного события',
  'Process has no id': 'У процесса нет идентификатора',
  'Element has no id': 'У элемента нет идентификатора',
  'Element has no name': 'У элемента нет имени',
  'Service task has no implementation': 'У сервисной задачи нет реализации',
  'User task has no assignee or candidates':
    'У пользовательской задачи нет исполнителя или кандидатов',
  'External worker task has no topic': 'У внешней задачи нет темы (topic)',
  'Call activity has no called element': 'У вызова процесса не указан вызываемый элемент',
  'Multi-instance collection or element variable must be set on multiInstanceLoopCharacteristics, not on the activity itself':
    'Атрибуты collection/elementVariable множественного экземпляра должны быть на multiInstanceLoopCharacteristics, а не на самом действии',
  'Sequence flow has a missing or invalid source':
    'У потока управления отсутствует или недопустим источник',
  'Sequence flow has a missing or invalid target':
    'У потока управления отсутствует или недопустима цель',
  'Failed to import BPMN XML': 'Не удалось импортировать BPMN XML',
  'Activiti namespace detected in XML; attributes will be migrated to Flowable on import':
    'В XML обнаружено пространство имён Activiti; при импорте атрибуты будут перенесены в Flowable',
  'Import produced a warning': 'Импорт завершился с предупреждением',
  'No issues': 'Нет проблем',
  'Execution listeners': 'Слушатели выполнения',
  'Task listeners': 'Слушатели задачи',
  Localization: 'Локализация',
  Documentation: 'Документация',
  Process: 'Процесс',
  Form: 'Форма',
  Task: 'Задача'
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