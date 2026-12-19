#!/usr/bin/env node
/**
 * Collect English UI strings for panel.ru.json from dependencies and extensions.
 * Usage:
 *   node packages/editor/scripts/extract-panel-keys.mjs [--missing]
 *   node packages/editor/scripts/extract-panel-keys.mjs --write-ru
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const paths = {
  flowableLib: path.join(
    repoRoot,
    'node_modules/@jylups/bpmn-js-properties-panel-flowable/lib'
  ),
  bpmnPanel: path.join(repoRoot, 'node_modules/bpmn-js-properties-panel/dist/index.js'),
  bpmnLint: path.join(repoRoot, 'node_modules/bpmn-js-bpmnlint/dist/index.esm.js'),
  sampleExtension: path.join(repoRoot, 'packages/sample-extension/src'),
  panelRu: path.join(repoRoot, 'packages/editor/src/locale/panel.ru.json')
};

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function walkDir(dir, extRe = /\.(js|ts|tsx)$/) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) files.push(...walkDir(full, extRe));
    else if (extRe.test(ent.name)) files.push(full);
  }
  return files;
}

function isUiString(s) {
  if (!s || s.length < 1) return false;
  if (/^https?:\/\//.test(s)) return false;
  if (s.includes('getEventLabel')) return false;
  if (s.startsWith('${get')) return false;
  if (s.length === 1) return false;
  return true;
}

function addString(keys, s) {
  if (!isUiString(s)) return;
  keys.add(s);
}

function extractTranslateCalls(content, keys) {
  const re = /translate\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g;
  let m;
  while ((m = re.exec(content))) {
    addString(keys, m[2].replace(/\\'/g, "'").replace(/\\"/g, '"'));
  }
}

function extractTextEntryLike(content, keys) {
  // textEntry(..., 'Label', { description: '...', tooltip: '...' })
  const textEntryRe =
    /textEntry\([^,]+,\s*['"]([^'"]+)['"](?:,\s*\{([^}]*)\})?/g;
  let m;
  while ((m = textEntryRe.exec(content))) {
    addString(keys, m[1]);
    if (m[2]) {
      extractPropStrings(m[2], keys);
    }
  }

  const checkboxRe =
    /checkboxEntry\([^,]+,\s*['"]([^'"]+)['"](?:,\s*\{([^}]*)\})?/g;
  while ((m = checkboxRe.exec(content))) {
    addString(keys, m[1]);
    if (m[2]) extractPropStrings(m[2], keys);
  }

  const booleanAttrRe =
    /booleanAttributeEntry\([^,]+,\s*['"]([^'"]+)['"],\s*['"]([^'"]+)['"](?:,\s*['"]([^'"]+)['"])?/g;
  while ((m = booleanAttrRe.exec(content))) {
    addString(keys, m[1]);
    if (m[3]) addString(keys, m[3]);
    else if (m[2] && m[2].length > 20) addString(keys, m[2]);
  }

  const bodyEntryRe =
    /bodyEntry\([^,]+,\s*['"]([^'"]+)['"](?:,\s*\{([^}]*)\})?/g;
  while ((m = bodyEntryRe.exec(content))) {
    addString(keys, m[1]);
    if (m[2]) extractPropStrings(m[2], keys);
  }

  // HISTORY_LEVELS style: label: 'Engine default'
  const labelRe = /label:\s*['"]([^'"]+)['"]/g;
  while ((m = labelRe.exec(content))) {
    addString(keys, m[1]);
  }

  const descRe = /description:\s*['"]([^'"]+)['"]/g;
  while ((m = descRe.exec(content))) {
    addString(keys, m[1]);
  }

  const tooltipRe = /tooltip:\s*['"]([^'"]+)['"]/g;
  while ((m = tooltipRe.exec(content))) {
    addString(keys, m[1]);
  }
}

function extractPropStrings(fragment, keys) {
  extractTranslateCalls(`translate('x') ${fragment}`, keys);
  const descRe = /description:\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = descRe.exec(fragment))) addString(keys, m[1]);
  const tooltipRe = /tooltip:\s*['"]([^'"]+)['"]/g;
  while ((m = tooltipRe.exec(fragment))) addString(keys, m[1]);
}

function formatTypeLabel(typeKey) {
  return typeKey
    .replace(/(\B[A-Z])/g, ' $1')
    .replace(/(\bNon Interrupting)/g, '($1)');
}

function extractIconsByType(content, keys) {
  const start = content.indexOf('var iconsByType = {');
  if (start === -1) return;
  const end = content.indexOf('};', start);
  const block = content.slice(start, end);
  const keyRe = /['"]([A-Za-z][A-Za-z0-9]*)['"]\s*:/g;
  let m;
  while ((m = keyRe.exec(block))) {
    const formatted = formatTypeLabel(m[1]);
    addString(keys, formatted);
    // NonInterrupting variant with parentheses in header label
    if (formatted.includes('Non Interrupting')) {
      addString(keys, formatted.replace('(Non Interrupting)', '(Non Interrupting)'));
    }
  }
}

function extractBpmnLint(content, keys) {
  const hardcoded = [
    'No Issues',
    '{errors} Errors, {warnings} Warnings',
    'Toggle linting overlays',
    'Issues for child elements'
  ];
  for (const s of hardcoded) addString(keys, s);
  extractTranslateCalls(content, keys);
}

function collectAllKeys() {
  const keys = new Set();

  for (const file of walkDir(paths.flowableLib)) {
    const content = readFile(file);
    extractTranslateCalls(content, keys);
    extractTextEntryLike(content, keys);
  }

  const panelContent = readFile(paths.bpmnPanel);
  extractTranslateCalls(panelContent, keys);
  extractTextEntryLike(panelContent, keys);
  extractIconsByType(panelContent, keys);

  extractBpmnLint(readFile(paths.bpmnLint), keys);

  for (const file of walkDir(paths.sampleExtension)) {
    const content = readFile(file);
    extractTranslateCalls(content, keys);
  }

  // literals from AsyncGroup booleanAttributeEntry third arg tooltips
  const asyncContent = readFile(
    path.join(paths.flowableLib, 'groups/AsyncGroup.js')
  );
  const tooltipThird =
    /booleanAttributeEntry\([^,]+,\s*['"][^'"]+['"],\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = tooltipThird.exec(asyncContent))) addString(keys, m[1]);

  return keys;
}

const keys = collectAllKeys();
const sorted = [...keys].sort((a, b) => a.localeCompare(b, 'en'));

function buildRuPanel() {
  const existing = JSON.parse(readFile(paths.panelRu));
  const merged = {};
  const untranslated = [];
  for (const key of sorted) {
    if (key in existing) {
      merged[key] = existing[key];
    } else if (key in panelRuOverrides) {
      merged[key] = panelRuOverrides[key];
    } else {
      untranslated.push(key);
    }
  }
  if (untranslated.length) {
    console.error('Missing Russian translations for:', untranslated);
    process.exit(1);
  }
  return merged;
}

if (process.argv.includes('--write-ru')) {
  const merged = buildRuPanel();
  fs.writeFileSync(paths.panelRu, `${JSON.stringify(merged, null, 2)}\n`);
  console.error(`Wrote ${Object.keys(merged).length} keys to ${paths.panelRu}`);
} else if (process.argv.includes('--missing')) {
  const existing = JSON.parse(readFile(paths.panelRu));
  const missing = sorted.filter((k) => !(k in existing));
  console.error(
    `Total extracted: ${sorted.length}, existing: ${Object.keys(existing).length}, missing: ${missing.length}`
  );
  console.log(JSON.stringify(missing, null, 2));
} else if (process.argv.includes('--json')) {
  console.log(JSON.stringify(sorted, null, 2));
} else {
  console.log(sorted.join('\n'));
  console.error(`\n# ${sorted.length} keys`);
}

const panelRuOverrides = {
  '— not assigned —': '— не назначено —',
  '{errors} Errors, {warnings} Warnings': '{errors} ошибок, {warnings} предупреждений',
  'A number or an expression': 'Число или выражение',
  'A variable name, or an expression such as ${order.items}':
    'Имя переменной или выражение, например ${order.items}',
  Activity: 'Действие',
  'All changes': 'Все изменения',
  Association: 'Ассоциация',
  'Async leave without wait states': 'Асинхронный выход без состояний ожидания',
  Asynchronous: 'Асинхронно',
  'Asynchronous leave': 'Асинхронный выход',
  Audit: 'Аудит',
  'Boundary Event': 'Граничное событие',
  'Business calendar': 'Бизнес-календарь',
  'Business Rule Task': 'Задача бизнес-правила',
  'Calendar used to compute the due date': 'Календарь для вычисления срока выполнения',
  'Calendar used to resolve the timer': 'Календарь для вычисления таймера',
  'Call Activity': 'Вызов процесса',
  Camel: 'Camel',
  'Cancel Boundary Event': 'Граничное событие отмены',
  'Cancel End Event': 'Конечное событие отмены',
  'Cancel Intermediate Catch Event': 'Промежуточное событие-ловушка отмены',
  'Case definition key': 'Ключ определения кейса',
  'Case from the same deployment': 'Кейс из того же развёртывания',
  'Case instance ID variable': 'Переменная идентификатора экземпляра кейса',
  'Case instance name': 'Имя экземпляра кейса',
  Category: 'Категория',
  Collaboration: 'Взаимодействие',
  'Collapsed Ad Hoc Sub Process': 'Свёрнутый ad-hoc подпроцесс',
  'Collapsed Sub Process': 'Свёрнутый подпроцесс',
  'Collection variable or expression': 'Переменная коллекции или выражение',
  'Comma-separated group IDs': 'Идентификаторы групп через запятую',
  'Comma-separated group IDs or expressions':
    'Идентификаторы групп или выражения через запятую',
  'Comma-separated rule names; empty runs all rules':
    'Имена правил через запятую; пусто — выполнить все правила',
  'Comma-separated user IDs': 'Идентификаторы пользователей через запятую',
  'Comma-separated user IDs or expressions':
    'Идентификаторы пользователей или выражения через запятую',
  'Comma-separated variable names': 'Имена переменных через запятую',
  'Compensate Boundary Event': 'Граничное событие компенсации',
  'Compensate End Event': 'Конечное событие компенсации',
  'Compensate Intermediate Catch Event': 'Промежуточное событие-ловушка компенсации',
  'Compensate Intermediate Throw Event': 'Промежуточное событие выброса компенсации',
  'Compensate Start Event': 'Стартовое событие компенсации',
  'Complete asynchronously': 'Завершать асинхронно',
  'Completer variable': 'Переменная завершившего',
  'Complex Gateway': 'Сложный шлюз',
  'Conditional Boundary Event': 'Граничное событие с условием',
  'Conditional Boundary Event (Non Interrupting)':
    'Граничное событие с условием (без прерывания)',
  'Conditional Flow': 'Условный поток',
  'Conditional Intermediate Catch Event': 'Промежуточное событие-ловушка с условием',
  'Conditional Intermediate Catch Event (Non Interrupting)':
    'Промежуточное событие-ловушка с условием (без прерывания)',
  'Conditional Start Event': 'Стартовое событие с условием',
  'Conditional Start Event (Non Interrupting)':
    'Стартовое событие с условием (без прерывания)',
  'Continue in a job after this element is executed.':
    'Продолжить выполнение в отдельной задаче после выполнения этого элемента.',
  'Continue in a job before this element is executed.':
    'Продолжить выполнение в отдельной задаче до выполнения этого элемента.',
  'Continue this process in a new transaction when the child ends.':
    'Продолжить этот процесс в новой транзакции после завершения дочернего.',
  'Create App Notification Task': 'Создать задачу уведомления приложения',
  'Create or update': 'Создать или обновить',
  'Create overview variable': 'Создать обзорную переменную',
  'Custom implementation instead of the rules engine':
    'Пользовательская реализация вместо движка правил',
  'Cycle end date': 'Дата окончания цикла',
  'Data Input': 'Ввод данных',
  'Data Input Association': 'Ассоциация ввода данных',
  'Data Object Reference': 'Ссылка на объект данных',
  'Data Output': 'Вывод данных',
  'Data Output Association': 'Ассоциация вывода данных',
  'Data Store Reference': 'Ссылка на хранилище данных',
  'Date pattern': 'Шаблон даты',
  'Decision (DMN)': 'Решение (DMN)',
  'Default Flow': 'Поток по умолчанию',
  'Deliver the signal to the catching executions in separate jobs.':
    'Доставлять сигнал ожидающим выполнениям в отдельных задачах.',
  'Directory assignment': 'Назначение из справочника',
  'Directory unavailable': 'Справочник недоступен',
  'Directory user': 'Пользователь из справочника',
  'Do not expose all process variables to the script.':
    'Не передавать все переменные процесса в скрипт.',
  'Do not include variables': 'Не включать переменные',
  'Eager execution fetching': 'Жадная загрузка выполнений',
  'Element index variable': 'Переменная индекса элемента',
  'Empty maps every exception': 'Пустое значение сопоставляет любое исключение',
  'End Event': 'Конечное событие',
  'Engine default': 'По умолчанию движка',
  'Error Boundary Event': 'Граничное событие ошибки',
  'Error code': 'Код ошибки',
  'Error End Event': 'Конечное событие ошибки',
  'Error Intermediate Catch Event': 'Промежуточное событие-ловушка ошибки',
  'Error Start Event': 'Стартовое событие ошибки',
  'Error variable': 'Переменная ошибки',
  'Error variable as transient': 'Переменная ошибки как временная',
  'Error variable in local scope': 'Переменная ошибки в локальной области',
  'Escalation Boundary Event': 'Граничное событие эскалации',
  'Escalation Boundary Event (Non Interrupting)':
    'Граничное событие эскалации (без прерывания)',
  'Escalation End Event': 'Конечное событие эскалации',
  'Escalation Intermediate Catch Event': 'Промежуточное событие-ловушка эскалации',
  'Escalation Intermediate Catch Event (Non Interrupting)':
    'Промежуточное событие-ловушка эскалации (без прерывания)',
  'Escalation Intermediate Throw Event': 'Промежуточное событие выброса эскалации',
  'Escalation Start Event': 'Стартовое событие эскалации',
  'Escalation Start Event (Non Interrupting)':
    'Стартовое событие эскалации (без прерывания)',
  'Event Based Gateway': 'Событийный шлюз',
  'Event correlation': 'Корреляция события',
  'Event output': 'Выход события',
  'Event payload': 'Полезная нагрузка события',
  'Event Sub Process': 'Подпроцесс-событие',
  'Exception class': 'Класс исключения',
  'Exclude the listed rules': 'Исключить перечисленные правила',
  'Exclusive Gateway': 'Исключающий шлюз',
  'Exclusive leave': 'Исключительный выход',
  'Expanded Ad Hoc Sub Process': 'Развёрнутый ad-hoc подпроцесс',
  'Expanded Sub Process': 'Развёрнутый подпроцесс',
  'Extension ID': 'Идентификатор расширения',
  'Fall back to the default tenant': 'Использовать тенанта по умолчанию',
  'Fetch all executions of an instance at once, which helps processes with many parallel paths.':
    'Загружать все выполнения экземпляра сразу — полезно при множестве параллельных веток.',
  'For example dd-MM-yyyy': 'Например, dd-MM-yyyy',
  'For example en, de or pt_BR': 'Например, en, de или pt_BR',
  'Form field validation': 'Проверка полей формы',
  'Form from the same deployment': 'Форма из того же развёртывания',
  Full: 'Полный',
  Gateway: 'Шлюз',
  Global: 'Глобальный',
  'Global (default)': 'Глобальный (по умолчанию)',
  Group: 'Группа',
  'Holds the collection element of each instance':
    'Содержит элемент коллекции для каждого экземпляра',
  HTTP: 'HTTP',
  'Include subclasses': 'Включая подклассы',
  'Inclusive Gateway': 'Включающий шлюз',
  'Inherit business key': 'Наследовать бизнес-ключ',
  'Inherit variables': 'Наследовать переменные',
  'Input variables': 'Входные переменные',
  Instance: 'Экземпляр',
  'Intermediate Throw Event': 'Промежуточное событие выброса',
  'ISO 8601 date after which the cycle stops':
    'Дата ISO 8601, после которой цикл прекращается',
  'ISO 8601 date or duration (P2DT4H), or an expression':
    'Дата или длительность ISO 8601 (P2DT4H), либо выражение',
  'ISO 8601 repeat, for example R5/PT7M': 'Повтор ISO 8601, например R5/PT7M',
  'Issues for child elements': 'Проблемы дочерних элементов',
  'Job category': 'Категория задачи',
  'Key (default)': 'Ключ (по умолчанию)',
  Lane: 'Дорожка',
  'Leave asynchronously even when the instances have no wait states.':
    'Выходить асинхронно даже если у экземпляров нет состояний ожидания.',
  'Lenient date parsing': 'Мягкий разбор дат',
  'Link Boundary Event': 'Граничное событие ссылки',
  'Link End Event': 'Конечное событие ссылки',
  'Link Intermediate Catch Event': 'Промежуточное событие-ловушка ссылки',
  'Link Intermediate Throw Event': 'Промежуточное событие выброса ссылки',
  'Loading directory…': 'Загрузка справочника…',
  Locale: 'Локаль',
  'Look the form up in the deployment of this process first (Flowable default).':
    'Сначала искать форму в развёртывании этого процесса (по умолчанию Flowable).',
  Mail: 'Почта',
  'Manual Task': 'Ручная задача',
  'Message Boundary Event': 'Граничное событие сообщения',
  'Message Boundary Event (Non Interrupting)':
    'Граничное событие сообщения (без прерывания)',
  'Message End Event': 'Конечное событие сообщения',
  'Message expression': 'Выражение сообщения',
  'Message Flow': 'Поток сообщений',
  'Message Intermediate Catch Event': 'Промежуточное событие-ловушка сообщения',
  'Message Intermediate Catch Event (Non Interrupting)':
    'Промежуточное событие-ловушка сообщения (без прерывания)',
  'Message Intermediate Throw Event': 'Промежуточное событие выброса сообщения',
  'Message Start Event': 'Стартовое событие сообщения',
  'Message Start Event (Non Interrupting)':
    'Стартовое событие сообщения (без прерывания)',
  'Multiple Boundary Event': 'Граничное событие множественного типа',
  'Multiple Boundary Event (Non Interrupting)':
    'Граничное событие множественного типа (без прерывания)',
  'Multiple End Event': 'Конечное событие множественного типа',
  'Multiple Intermediate Catch Event': 'Промежуточное событие-ловушка множественного типа',
  'Multiple Intermediate Catch Event (Non Interrupting)':
    'Промежуточное событие-ловушка множественного типа (без прерывания)',
  'Multiple Intermediate Throw Event': 'Промежуточное событие выброса множественного типа',
  'Multiple Start Event': 'Стартовое событие множественного типа',
  'Multiple Start Event (Non Interrupting)':
    'Стартовое событие множественного типа (без прерывания)',
  'No Issues': 'Нет проблем',
  None: 'Нет',
  'Out mappings in local scope': 'Выходные сопоставления в локальной области',
  Owner: 'Владелец',
  'Parallel Boundary Event (Non Interrupting)':
    'Параллельное граничное событие (без прерывания)',
  'Parallel Gateway': 'Параллельный шлюз',
  'Parallel in the same transaction': 'Параллельно в той же транзакции',
  'Parallel Intermediate Catch Event (Non Interrupting)':
    'Параллельное промежуточное событие-ловушка (без прерывания)',
  'Parallel Multiple Boundary Event': 'Граничное событие параллельного множественного типа',
  'Parallel Multiple Intermediate Catch Event':
    'Промежуточное событие-ловушка параллельного множественного типа',
  'Parallel Multiple Start Event': 'Стартовое событие параллельного множественного типа',
  'Parallel Multiple Start Event (Non Interrupting)':
    'Стартовое событие параллельного множественного типа (без прерывания)',
  Participant: 'Участник',
  'Pass all variables of this process to the child.':
    'Передать все переменные этого процесса дочернему.',
  'Process definition key or ID, or an expression':
    'Ключ или идентификатор определения процесса, либо выражение',
  'Process instance': 'Экземпляр процесса',
  'Process instance ID variable': 'Переменная идентификатора экземпляра процесса',
  'Process instance name': 'Имя экземпляра процесса',
  'Process variable to store the value in; defaults to the ID':
    'Переменная процесса для сохранения значения; по умолчанию — идентификатор',
  Readable: 'Доступно для чтения',
  'Reads and writes the value through an expression':
    'Читает и записывает значение через выражение',
  'Receive Task': 'Задача приёма',
  Required: 'Обязательно',
  'Resolves the message name at runtime, instead of the message reference':
    'Определяет имя сообщения во время выполнения вместо ссылки на сообщение',
  'Resolves the signal name at runtime, instead of the signal reference':
    'Определяет имя сигнала во время выполнения вместо ссылки на сигнал',
  'Result variable as transient': 'Переменная результата как временная',
  'Result variable in local scope': 'Переменная результата в локальной области',
  'Root cause class': 'Класс первопричины',
  Rules: 'Правила',
  'Run the job exclusively: jobs of the same process instance do not run at the same time.':
    'Выполнять задачу исключительно: задачи одного экземпляра процесса не выполняются одновременно.',
  'Run the leave job exclusively.': 'Выполнять задачу выхода исключительно.',
  'Run the request in parallel with other HTTP tasks of the same transaction.':
    'Выполнять запрос параллельно с другими HTTP-задачами той же транзакции.',
  'Script Task': 'Скриптовая задача',
  'Send only the mapped input to the worker, not all process variables.':
    'Передавать воркеру только сопоставленный вход, а не все переменные процесса.',
  'Send Task': 'Задача отправки',
  'Sequence Flow': 'Поток выполнения',
  'Service Task': 'Сервисная задача',
  'Set on the signal, so it applies to every event that uses it.':
    'Задаётся на сигнале и применяется ко всем событиям, которые его используют.',
  Shell: 'Shell',
  'Signal Boundary Event': 'Граничное событие сигнала',
  'Signal Boundary Event (Non Interrupting)':
    'Граничное событие сигнала (без прерывания)',
  'Signal End Event': 'Конечное событие сигнала',
  'Signal expression': 'Выражение сигнала',
  'Signal Intermediate Catch Event': 'Промежуточное событие-ловушка сигнала',
  'Signal Intermediate Catch Event (Non Interrupting)':
    'Промежуточное событие-ловушка сигнала (без прерывания)',
  'Signal Intermediate Throw Event': 'Промежуточное событие выброса сигнала',
  'Signal Start Event': 'Стартовое событие сигнала',
  'Signal Start Event (Non Interrupting)':
    'Стартовое событие сигнала (без прерывания)',
  'Skip expression': 'Выражение пропуска',
  'Skips the task when true; needs the _FLOWABLE_SKIP_EXPRESSION_ENABLED variable':
    'Пропускает задачу при true; требуется переменная _FLOWABLE_SKIP_EXPRESSION_ENABLED',
  'Source type': 'Тип источника',
  'Start Event': 'Стартовое событие',
  'Start typing "${}" to create an expression.':
    'Начните ввод «${}», чтобы создать выражение.',
  'Store as transient variable': 'Сохранять как временную переменную',
  'Store script variables': 'Сохранять переменные скрипта',
  'Store variables defined in the script as process variables (older engines).':
    'Сохранять переменные скрипта как переменные процесса (устаревшие движки).',
  'Stores the caught error': 'Сохраняет перехваченную ошибку',
  'Takes the flow without evaluating its condition when true; needs the _FLOWABLE_SKIP_EXPRESSION_ENABLED variable':
    'Выбирает поток без проверки условия при true; требуется переменная _FLOWABLE_SKIP_EXPRESSION_ENABLED',
  'Target expression': 'Выражение цели',
  'Target type': 'Тип цели',
  'Target variable': 'Целевая переменная',
  'Task ID variable': 'Переменная идентификатора задачи',
  'Terminate all': 'Завершить все',
  'Terminate all instances of the enclosing multi-instance activity.':
    'Завершить все экземпляры охватывающего действия с мультиэкземпляром.',
  'Terminate End Event': 'Конечное событие завершения',
  'Terminate multi-instance': 'Завершить мультиэкземпляр',
  'Terminate the whole process instance, including parent processes.':
    'Завершить весь экземпляр процесса, включая родительские процессы.',
  'Text Annotation': 'Текстовая аннотация',
  'Text or expression; jobs can be executed per category':
    'Текст или выражение; задачи могут выполняться по категориям',
  'The task waits until it is triggered after its implementation ran.':
    'Задача ждёт срабатывания после выполнения своей реализации.',
  'Throw asynchronously': 'Выбрасывать асинхронно',
  'Timer Boundary Event': 'Граничное событие таймера',
  'Timer Boundary Event (Non Interrupting)':
    'Граничное событие таймера (без прерывания)',
  'Timer Intermediate Catch Event': 'Промежуточное событие-ловушка таймера',
  'Timer Intermediate Catch Event (Non Interrupting)':
    'Промежуточное событие-ловушка таймера (без прерывания)',
  'Timer Start Event': 'Стартовое событие таймера',
  'Timer Start Event (Non Interrupting)':
    'Стартовое событие таймера (без прерывания)',
  'Toggle linting overlays': 'Переключить оверлеи проверки',
  Transaction: 'Транзакция',
  Transient: 'Временная',
  'Trigger correlation': 'Корреляция триггера',
  'Trigger event output': 'Выход события-триггера',
  Triggerable: 'Можно инициировать',
  'true, false or an expression': 'true, false или выражение',
  'User ID or expression, for example ${initiator}':
    'Идентификатор пользователя или выражение, например ${initiator}',
  'User Task': 'Пользовательская задача',
  Variable: 'Переменная',
  'Variable that receives the ID of the created task':
    'Переменная, получающая идентификатор созданной задачи',
  'Variable that receives the ID of the user who completes the task':
    'Переменная, получающая идентификатор пользователя, завершившего задачу',
  'Variable that receives the ID of the user who starts the process':
    'Переменная, получающая идентификатор пользователя, запустившего процесс',
  'Worker input': 'Вход воркера',
  'Worker output': 'Выход воркера',
  Writable: 'Доступно для записи'
};