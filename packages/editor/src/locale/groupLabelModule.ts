import type { ModuleDeclaration } from 'didi';

/** Ensures hardcoded English group labels from providers are run through translate(). */
class GroupLabelTranslateProvider {
  static $inject = ['propertiesPanel', 'translate'];

  constructor(
    propertiesPanel: { registerProvider: (priority: number, provider: unknown) => void },
    private readonly translate: (key: string) => string
  ) {
    propertiesPanel.registerProvider(1700, this);
  }

  getGroups(_element: unknown) {
    return (groups: Array<{ label?: string }>) =>
      groups.map((group) => {
        if (typeof group.label !== 'string') {
          return group;
        }
        return {
          ...group,
          label: this.translate(group.label)
        };
      });
  }
}

export const groupLabelTranslateModule: ModuleDeclaration = {
  __init__: ['groupLabelTranslateProvider'],
  groupLabelTranslateProvider: ['type', GroupLabelTranslateProvider]
};