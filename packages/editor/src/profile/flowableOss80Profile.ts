import type { ModuleDeclaration } from 'didi';

/**
 * Property panel group ids hidden when the Flowable OSS 8.0.0 profile is active.
 * See docs/flowable-oss-8.0.0-profile.md for rationale.
 */
export const FLOWABLE_OSS_80_HIDDEN_GROUP_IDS = new Set([
  'flowable-eventRegistry',
  'flowable-eventOut',
  'flowable-eventCorrelation',
  'flowable-eventListeners',
  'flowable-sendEvent',
  'flowable-eventIn',
  'flowable-triggerCorrelation',
  'flowable-case',
  'flowable-variableAggregations',
  'flowable-httpHandlers',
  'flowable-mapExceptions'
]);

/** Entry ids removed from otherwise visible groups (commercial / non-OSS). */
export const FLOWABLE_OSS_80_HIDDEN_ENTRY_IDS = new Set([
  'flowable-historyLevel',
  'flowable-includeInHistory',
  'flowable-isEagerExecutionFetching'
]);

/** Select option values hidden for history-related entries in OSS. */
export const FLOWABLE_OSS_80_COMMERCIAL_HISTORY_LEVELS = new Set(['instance', 'task']);

type PropertiesGroup = {
  id: string;
  label?: string;
  entries?: Array<{ id: string; component: unknown; isEdited?: unknown }>;
};

const PROFILE_PRIORITY = 1600;

class FlowableOss80ProfileProvider {
  static $inject = ['propertiesPanel', 'translate'];

  constructor(
    propertiesPanel: { registerProvider: (priority: number, provider: unknown) => void },
    private readonly translate: (key: string) => string
  ) {
    propertiesPanel.registerProvider(PROFILE_PRIORITY, this);
  }

  getGroups(_element: unknown) {
    return (groups: PropertiesGroup[]) => {
      const filtered = groups
        .filter((group) => !FLOWABLE_OSS_80_HIDDEN_GROUP_IDS.has(group.id))
        .map((group) => this.filterGroupEntries(group));

      return filtered.map((group) => ({
        ...group,
        label:
          typeof group.label === 'string' ? this.translate(group.label) : group.label
      }));
    };
  }

  private filterGroupEntries(group: PropertiesGroup): PropertiesGroup {
    if (!group.entries?.length) {
      return group;
    }

    const entries = group.entries.filter(
      (entry) => !FLOWABLE_OSS_80_HIDDEN_ENTRY_IDS.has(entry.id)
    );

    if (entries.length === group.entries.length) {
      return group;
    }

    return { ...group, entries };
  }
}

export interface FlowableOss80ProfileOptions {
  /** When false, no groups are hidden (default: true). */
  active?: boolean;
}

/**
 * Filters or relabels properties-panel groups for Flowable Open Source 8.0.0.
 * Uses the standard provider priority chain — no fork of @jylups packages.
 */
export function createFlowableOss80ProfileModule(
  options?: FlowableOss80ProfileOptions
): ModuleDeclaration {
  if (options?.active === false) {
    return { };
  }

  return {
    __init__: ['flowableOss80ProfileProvider'],
    flowableOss80ProfileProvider: ['type', FlowableOss80ProfileProvider]
  };
}