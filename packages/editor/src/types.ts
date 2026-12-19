import type { ModuleDeclaration } from 'didi';

export type Locale = 'en' | 'ru';

export type LocaleConfig =
  | Locale
  | {
      locale?: Locale;
      /** Additional or override translation entries for the diagram UI. */
      translations?: Record<string, string>;
    };

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

/** Single validation or import advisory tied optionally to a diagram element. */
export interface Diagnostic {
  severity: DiagnosticSeverity;
  source: 'client-lint' | 'external' | 'import';
  message: string;
  /** When set, use {@link FlowableBpmnEditor.focusElement} from UI click handlers. */
  elementId?: string;
}

/** Outcome of {@link FlowableBpmnEditor.importXML} / {@link FlowableBpmnEditor.createNewDiagram}. */
export interface ImportResult {
  warnings: Diagnostic[];
  errors: Diagnostic[];
}

export interface ValidateContext {
  /** Resolves Flowable/bpmn services from the underlying modeler. */
  get<T = unknown>(name: string): T;
}

export type ExternalValidator = (
  context: ValidateContext
) => Diagnostic[] | Promise<Diagnostic[]>;

/** Optional app-supplied data (e.g. directory services) exposed to extensions. */
export type DataProviders = Record<string, unknown>;

export interface FlowableOss80ProfileOptions {
  /**
   * When true (default), hide or trim commercial / optional-module fields in the
   * properties panel for Flowable OSS 8.0.0.
   */
  active?: boolean;
}

export interface FlowableBpmnEditorOptions {
  /** Canvas mount point. */
  container: HTMLElement;
  /** Properties panel mount point. */
  propertiesPanelContainer: HTMLElement;
  additionalModules?: ModuleDeclaration[];
  moddleExtensions?: Record<string, object>;
  locale?: LocaleConfig;
  externalValidators?: ExternalValidator[];
  dataProviders?: DataProviders;
  /**
   * Flowable OSS 8.0.0 properties-panel profile (enabled by default).
   * Set `{ active: false }` to show all jylups groups.
   */
  flowableOss80Profile?: FlowableOss80ProfileOptions | boolean;
  /** Passed through to bpmn-js-bpmnlint inside @jylups/flowable-bpmn-js Modeler. */
  linting?: {
    active?: boolean;
    bpmnlint?: object;
  };
}

export interface CreateNewDiagramOptions {
  /** BPMN process id (default from jylups helper). */
  processId?: string;
  processName?: string;
}

export interface ExportXMLOptions {
  /** Pretty-print XML (default `true`). */
  format?: boolean;
}

export type EditorEvent =
  | 'changed'
  | 'historyChanged'
  | 'selectionChanged'
  | 'import'
  | 'diagnostics';

export type EditorEventHandler = (payload?: unknown) => void;

/** Stable ids for well-known Flowable properties panel groups (jylups adapter). */
export const FLOWABLE_PROPERTY_GROUPS = {
  assignment: 'flowable-assignment',
  implementation: 'flowable-implementation',
  general: 'general'
} as const;