import { describe, expect, it } from 'vitest';

import { analyzeImportXml } from '../../src/import/importAnalysis.js';

describe('analyzeImportXml', () => {
  it('flags Activiti namespace migration', () => {
    const xml = `<definitions xmlns:activiti="http://activiti.org/bpmn"><process id="p"/></definitions>`;
    const diagnostics = analyzeImportXml(xml);
    expect(diagnostics.some((d) => d.message.includes('Activiti'))).toBe(true);
  });

  it('preserves unknown namespace notice', () => {
    const xml = `<definitions xmlns:custom="http://example.com/custom"><process id="p"/></definitions>`;
    const diagnostics = analyzeImportXml(xml);
    expect(diagnostics.some((d) => d.message.includes('custom'))).toBe(true);
  });
});

describe('ExternalValidator contract', () => {
  it('maps host validation to element ids', async () => {
    const external: import('../../src/types.js').ExternalValidator = async () => [
      {
        severity: 'warning',
        source: 'external',
        message: 'Host rule',
        elementId: 'Task_1'
      }
    ];

    const result = await external({ get: <T>() => ({}) as T });
    expect(result[0]?.elementId).toBe('Task_1');
    expect(result[0]?.source).toBe('external');
  });
});