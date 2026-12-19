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
        ],
        get: () => undefined
      }
    });
    expect(diagnostics.some((d) => d.severity === 'error')).toBe(true);
  });

  it('errors on service task without implementation', () => {
    const diagnostics = runClientLint({
      elementRegistry: {
        getAll: () => [
          {
            id: 'Task_1',
            type: 'bpmn:ServiceTask',
            businessObject: { id: 'Task_1', name: 'Sync' }
          }
        ],
        get: () => undefined
      }
    });
    expect(diagnostics.some((d) => d.severity === 'error' && d.message.includes('implementation'))).toBe(
      true
    );
  });

  it('errors when MI collection is on activity instead of loop characteristics', () => {
    const diagnostics = runClientLint({
      elementRegistry: {
        getAll: () => [
          {
            id: 'Sub_1',
            type: 'bpmn:SubProcess',
            businessObject: {
              id: 'Sub_1',
              collection: '${items}',
              loopCharacteristics: {
                $type: 'bpmn:MultiInstanceLoopCharacteristics',
                isSequential: false
              }
            }
          }
        ],
        get: () => undefined
      }
    });
    expect(diagnostics.some((d) => d.message.includes('multiInstanceLoopCharacteristics'))).toBe(true);
  });

  it('errors on call activity without called element', () => {
    const diagnostics = runClientLint({
      elementRegistry: {
        getAll: () => [
          {
            id: 'Call_1',
            type: 'bpmn:CallActivity',
            businessObject: { id: 'Call_1' }
          }
        ],
        get: () => undefined
      }
    });
    expect(diagnostics.some((d) => d.message.includes('called element'))).toBe(true);
  });
});