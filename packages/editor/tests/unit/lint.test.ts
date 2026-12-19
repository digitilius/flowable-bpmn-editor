import { describe, expect, it } from 'vitest';

import { runClientLint } from '../../src/lint/clientLint.js';

describe('runClientLint', () => {
  it('flags executable process without start event', () => {
    const diagnostics = runClientLint({
      elementRegistry: {
        getAll: () => [
          {
            id: 'Process_1',
            type: 'bpmn:Process',
            businessObject: {
              id: 'Process_1',
              isExecutable: true,
              flowElements: [{ $type: 'bpmn:EndEvent' }]
            }
          }
        ]
      }
    });
    expect(diagnostics.some((d) => d.severity === 'error')).toBe(true);
  });

  it('warns on service task without implementation', () => {
    const diagnostics = runClientLint({
      elementRegistry: {
        getAll: () => [
          {
            id: 'Task_1',
            type: 'bpmn:ServiceTask',
            businessObject: { id: 'Task_1', name: 'Sync' }
          }
        ]
      }
    });
    expect(diagnostics.some((d) => d.message.includes('implementation'))).toBe(true);
  });
});