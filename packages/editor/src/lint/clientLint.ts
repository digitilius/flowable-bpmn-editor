import type { Diagnostic } from '../types.js';

function isElement(element: { type: string }, type: string): boolean {
  return element.type === type;
}

export interface LintServices {
  elementRegistry: {
    getAll(): Array<{ id: string; type: string; businessObject: Record<string, unknown> }>;
  };
  translate?(template: string): string;
}

function t(services: LintServices, key: string): string {
  return services.translate?.(key) ?? key;
}

/**
 * Fast client-side checks — not a guarantee of deployability to Flowable.
 */
export function runClientLint(services: LintServices): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const elements = services.elementRegistry.getAll();

  const processes = elements.filter((el) => isElement(el, 'bpmn:Process'));
  for (const process of processes) {
    const bo = process.businessObject;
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
    if (!bo.id) {
      diagnostics.push({
        severity: 'warning',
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
          severity: 'warning',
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
          severity: 'warning',
          source: 'client-lint',
          message: t(services, 'External worker task has no topic'),
          elementId: element.id
        });
      }
    }
  }

  return diagnostics;
}