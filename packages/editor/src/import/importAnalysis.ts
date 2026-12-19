import type { Diagnostic } from '../types.js';

const ACTIVITI_NS_PATTERN = /xmlns:activiti=|activiti:[A-Za-z]/;
const UNKNOWN_PREFIX_PATTERN = /xmlns:([a-zA-Z0-9_-]+)=/g;
const KNOWN_PREFIXES = new Set([
  'xmlns',
  'bpmn',
  'bpmndi',
  'flowable',
  'activiti',
  'omgdc',
  'omgdi',
  'xsi',
  'xsd',
  'dc',
  'di',
  'app'
]);

export function analyzeImportXml(
  xml: string,
  translate?: (key: string) => string
): Diagnostic[] {
  const t = translate ?? ((key: string) => key);
  const diagnostics: Diagnostic[] = [];

  if (ACTIVITI_NS_PATTERN.test(xml)) {
    diagnostics.push({
      severity: 'warning',
      source: 'import',
      message: t(
        'Activiti namespace detected in XML; attributes will be migrated to Flowable on import'
      )
    });
  }

  const unknown = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = UNKNOWN_PREFIX_PATTERN.exec(xml)) !== null) {
    const prefix = match[1]!.toLowerCase();
    if (!KNOWN_PREFIXES.has(prefix)) {
      unknown.add(match[1]!);
    }
  }

  for (const prefix of [...unknown].sort()) {
    diagnostics.push({
      severity: 'info',
      source: 'import',
      message: t('Unknown XML namespace prefix will be preserved: {prefix}').replace(
        '{prefix}',
        prefix
      )
    });
  }

  return diagnostics;
}

export function normalizeImportWarning(
  warning: unknown,
  translate?: (key: string) => string
): Diagnostic {
  const t = translate ?? ((key: string) => key);
  const message =
    typeof warning === 'string'
      ? warning
      : String((warning as { message?: string }).message ?? warning);

  return {
    severity: 'warning',
    source: 'import',
    message: message || t('Import produced a warning')
  };
}