import type { Diagnostic } from '../types.js';

function isElement(element: { type: string }, type: string): boolean {
  return element.type === type;
}

export interface LintServices {
  elementRegistry: {
    getAll(): Array<{ id: string; type: string; businessObject: Record<string, unknown> }>;
    get(id: string): { id: string; type: string; businessObject: Record<string, unknown> } | undefined;
  };
  translate?(template: string): string;
}

function t(services: LintServices, key: string): string {
  return services.translate?.(key) ?? key;
}

function isFlowNodeType(type: string): boolean {
  return type.startsWith('bpmn:') && !isElement({ type }, 'bpmn:Process');
}

function getLoopCharacteristics(bo: Record<string, unknown>): Record<string, unknown> | null {
  const loop = bo.loopCharacteristics as Record<string, unknown> | undefined;
  if (loop && (loop.$type as string) === 'bpmn:MultiInstanceLoopCharacteristics') {
    return loop;
  }
  return null;
}

/**
 * Fast client-side checks — not a guarantee of deployability to Flowable.
 */
export function runClientLint(services: LintServices): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const elements = services.elementRegistry.getAll();
  const byId = new Map(elements.map((el) => [el.id, el]));

  const processes = elements.filter((el) => isElement(el, 'bpmn:Process'));
  for (const process of processes) {
    const bo = process.businessObject;
    if (!bo.id) {
      diagnostics.push({
        severity: 'error',
        source: 'client-lint',
        message: t(services, 'Process has no id'),
        elementId: process.id
      });
    }

    if (bo.isExecutable) {
      const flowElements = (bo.flowElements as unknown[] | undefined) ?? [];
      const hasStart = flowElements.some(
        (fe) => (fe as { $type?: string }).$type === 'bpmn:StartEvent'
      );
      if (!hasStart) {
        diagnostics.push({
          severity: 'error',
          source: 'client-lint',
          message: t(services, 'Executable process must have a start event'),
          elementId: process.id
        });
      }

      const hasEnd = flowElements.some(
        (fe) => (fe as { $type?: string }).$type === 'bpmn:EndEvent'
      );
      if (!hasEnd) {
        diagnostics.push({
          severity: 'warning',
          source: 'client-lint',
          message: t(services, 'Process has no end event'),
          elementId: process.id
        });
      }
    }
  }

  for (const element of elements) {
    const bo = element.businessObject;
    if (!bo.id && isFlowNodeType(element.type)) {
      diagnostics.push({
        severity: 'error',
        source: 'client-lint',
        message: t(services, 'Element has no id'),
        elementId: element.id
      });
    }
    if (
      !bo.name &&
      isElement(element, 'bpmn:FlowNode') &&
      !isElement(element, 'bpmn:Process')
    ) {
      diagnostics.push({
        severity: 'info',
        source: 'client-lint',
        message: t(services, 'Element has no name'),
        elementId: element.id
      });
    }

    const collectionOnActivity = bo.collection || bo.elementVariable;
    const mi = getLoopCharacteristics(bo);
    if (collectionOnActivity) {
      diagnostics.push({
        severity: 'error',
        source: 'client-lint',
        message: t(
          services,
          'Multi-instance collection or element variable must be set on multiInstanceLoopCharacteristics, not on the activity itself'
        ),
        elementId: element.id
      });
    }

    if (isElement(element, 'bpmn:CallActivity')) {
      const calledElement = bo.calledElement as string | undefined;
      if (!calledElement) {
        diagnostics.push({
          severity: 'error',
          source: 'client-lint',
          message: t(services, 'Call activity has no called element'),
          elementId: element.id
        });
      }
    }

    if (isElement(element, 'bpmn:ServiceTask')) {
      const attrs = bo as Record<string, unknown>;
      const hasImpl =
        attrs.class ||
        attrs.delegateExpression ||
        attrs.expression ||
        attrs.type ||
        attrs.operationRef;
      if (!hasImpl) {
        diagnostics.push({
          severity: 'error',
          source: 'client-lint',
          message: t(services, 'Service task has no implementation'),
          elementId: element.id
        });
      }
    }

    if (isElement(element, 'bpmn:UserTask')) {
      const attrs = bo as Record<string, unknown>;
      const hasAssignment =
        attrs.assignee ||
        attrs.candidateUsers ||
        attrs.candidateGroups ||
        attrs.owner;
      if (!hasAssignment) {
        diagnostics.push({
          severity: 'info',
          source: 'client-lint',
          message: t(services, 'User task has no assignee or candidates'),
          elementId: element.id
        });
      }
    }

    if (
      isElement(element, 'bpmn:ServiceTask') &&
      (bo as { type?: string }).type === 'external'
    ) {
      const topic = (bo as { topic?: string }).topic;
      if (!topic) {
        diagnostics.push({
          severity: 'error',
          source: 'client-lint',
          message: t(services, 'External worker task has no topic'),
          elementId: element.id
        });
      }
    }

    if (isElement(element, 'bpmn:SequenceFlow')) {
      const sourceRef = bo.sourceRef as { id?: string } | undefined;
      const targetRef = bo.targetRef as { id?: string } | undefined;
      if (!sourceRef?.id || !byId.has(sourceRef.id)) {
        diagnostics.push({
          severity: 'error',
          source: 'client-lint',
          message: t(services, 'Sequence flow has a missing or invalid source'),
          elementId: element.id
        });
      }
      if (!targetRef?.id || !byId.has(targetRef.id)) {
        diagnostics.push({
          severity: 'error',
          source: 'client-lint',
          message: t(services, 'Sequence flow has a missing or invalid target'),
          elementId: element.id
        });
      }
    }
  }

  return diagnostics;
}