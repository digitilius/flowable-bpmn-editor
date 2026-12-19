import { Group, isSelectEntryEdited } from '@bpmn-io/properties-panel';

import { is } from 'bpmn-js/lib/util/ModelUtil.js';

import { DirectoryUserSelect } from './DirectoryUserSelect.js';

/** Matches @jylups/bpmn-js-properties-panel-flowable Assignment group id. */
const FLOWABLE_ASSIGNMENT_GROUP_ID = 'flowable-assignment';

const SAMPLE_ASSIGNMENT_GROUP_ID = 'app-directory-assignment';
const HIGH_PRIORITY = 1500;

class DirectoryAssignmentProvider {
  static $inject = ['propertiesPanel', 'translate'];

  constructor(
    propertiesPanel: { registerProvider: (p: number, provider: unknown) => void },
    private readonly translate: (key: string) => string
  ) {
    propertiesPanel.registerProvider(HIGH_PRIORITY, this);
  }

  getGroups(element: unknown) {
    return (groups: Array<{ id: string }>) => {
      if (!is(element as object, 'bpmn:UserTask')) {
        return groups;
      }

      const filtered = groups.filter(
        (g) => g.id !== FLOWABLE_ASSIGNMENT_GROUP_ID
      );

      const assignmentGroup = {
        id: SAMPLE_ASSIGNMENT_GROUP_ID,
        label: this.translate('Directory assignment'),
        component: Group,
        shouldOpen: true,
        entries: [
          {
            id: 'app-directory-user',
            component: DirectoryUserSelect,
            isEdited: isSelectEntryEdited
          }
        ]
      };

      const generalIndex = filtered.findIndex((g) => g.id === 'general');
      if (generalIndex >= 0) {
        filtered.splice(generalIndex + 1, 0, assignmentGroup);
      } else {
        filtered.unshift(assignmentGroup);
      }

      return filtered;
    };
  }
}

export const DirectoryAssignmentProviderModule = {
  __init__: ['directoryAssignmentProvider'],
  directoryAssignmentProvider: ['type', DirectoryAssignmentProvider]
};

export { SAMPLE_ASSIGNMENT_GROUP_ID };