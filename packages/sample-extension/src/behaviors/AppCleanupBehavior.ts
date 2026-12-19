import { is } from 'bpmn-js/lib/util/ModelUtil.js';

/**
 * Clears app:* user-task attributes when the task type changes (undoable via replace command).
 */
class AppCleanupBehavior {
  static $inject = ['eventBus', 'commandStack'];

  constructor(
    eventBus: { on: (event: string, priority: number, fn: (e: unknown) => void) => void },
    private readonly commandStack: {
      execute: (cmd: string, context: object) => void;
    }
  ) {
    eventBus.on('commandStack.shape.replace.postExecuted', 500, (event) => {
      const context = (event as { context: { newShape: { businessObject: object } } })
        .context;
      const { newShape } = context;

      if (is(newShape, 'bpmn:UserTask')) {
        return;
      }

      const bo = newShape.businessObject as Record<string, unknown>;
      if (!bo.directoryUserId && !bo.directoryUserLabel && !bo.applicationTaskKind) {
        return;
      }

      this.commandStack.execute('element.updateModdleProperties', {
        element: newShape,
        moddleElement: bo,
        properties: {
          directoryUserId: undefined,
          directoryUserLabel: undefined,
          applicationTaskKind: undefined
        }
      });
    });
  }
}

export const AppCleanupBehaviorModule = {
  __init__: ['appCleanupBehavior'],
  appCleanupBehavior: ['type', AppCleanupBehavior]
};