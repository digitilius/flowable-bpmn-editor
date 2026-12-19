export type UiLocale = 'en' | 'ru';

const messages: Record<UiLocale, Record<string, string>> = {
  en: {
    newProcess: 'New process',
    openFile: 'Open BPMN/XML…',
    exportXml: 'Export BPMN XML',
    exportSvg: 'Export SVG',
    undo: 'Undo',
    redo: 'Redo',
    zoomIn: 'Zoom +',
    zoomOut: 'Zoom −',
    fitView: 'Fit view',
    language: 'Language',
    mode: 'Mode',
    modeStandard: 'Standard',
    modeExtended: 'Extended (sample extension)',
    samples: 'Sample process',
    dirtyClean: 'Saved',
    dirtyModified: 'Modified',
    diagnostics: 'Diagnostics',
    sampleSimpleApproval: 'Simple approval',
    sampleAutomated: 'Automated (service + external worker)',
    sampleCallActivity: 'Call activity + multi-instance',
    sampleExtension: 'With sample extension'
  },
  ru: {
    newProcess: 'Новый процесс',
    openFile: 'Открыть BPMN/XML…',
    exportXml: 'Экспорт BPMN XML',
    exportSvg: 'Экспорт SVG',
    undo: 'Отменить',
    redo: 'Повторить',
    zoomIn: 'Увеличить',
    zoomOut: 'Уменьшить',
    fitView: 'Вписать',
    language: 'Язык',
    mode: 'Режим',
    modeStandard: 'Стандартный',
    modeExtended: 'Расширенный (пример)',
    samples: 'Пример процесса',
    dirtyClean: 'Сохранено',
    dirtyModified: 'Изменён',
    diagnostics: 'Диагностика',
    sampleSimpleApproval: 'Простое согласование',
    sampleAutomated: 'Автоматизация (service + external worker)',
    sampleCallActivity: 'Call activity + multi-instance',
    sampleExtension: 'С расширением-примером'
  }
};

export function t(locale: UiLocale, key: string): string {
  return messages[locale][key] ?? messages.en[key] ?? key;
}