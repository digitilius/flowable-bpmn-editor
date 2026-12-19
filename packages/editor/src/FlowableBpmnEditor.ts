import { Modeler, createNewDiagramXML } from '@jylups/flowable-bpmn-js';

import type {
  CreateNewDiagramOptions,
  Diagnostic,
  EditorEvent,
  ExportXMLOptions,
  ExternalValidator,
  FlowableBpmnEditorOptions,
  ImportResult
} from './types.js';
import { TypedEventBus } from './events.js';
import { analyzeImportXml, normalizeImportWarning } from './import/importAnalysis.js';
import { createTranslateModule } from './locale/translateModule.js';
import { groupLabelTranslateModule } from './locale/groupLabelModule.js';
import { runClientLint } from './lint/clientLint.js';
import { createFlowableOss80ProfileModule } from './profile/flowableOss80Profile.js';

/**
 * Embeddable BPMN modeler for Flowable Open Source 8.0.0.
 *
 * Wraps `@jylups/flowable-bpmn-js` with a stable host API: import/export, undo stack,
 * diagnostics, locale, OSS 8.0.0 properties profile, and extension hooks via
 * `additionalModules` / `moddleExtensions`.
 *
 * @example
 * ```ts
 * const editor = new FlowableBpmnEditor({
 *   container: document.getElementById('canvas')!,
 *   propertiesPanelContainer: document.getElementById('properties')!,
 * });
 * await editor.createNewDiagram();
 * ```
 */
export class FlowableBpmnEditor {
  private modeler: Modeler | null = null;
  private readonly options: FlowableBpmnEditorOptions;
  private readonly events = new TypedEventBus();
  private dirty = false;
  private destroyed = false;
  private lastDiagnostics: Diagnostic[] = [];
  private readonly dataProviders: Record<string, unknown>;

  /** Creates an editor instance. The bpmn.io “Powered by” logo remains visible on the canvas. */
  constructor(options: FlowableBpmnEditorOptions) {
    this.options = options;
    this.dataProviders = { ...(options.dataProviders ?? {}) };

    const ossProfileActive =
      options.flowableOss80Profile === undefined ||
      options.flowableOss80Profile === true ||
      (typeof options.flowableOss80Profile === 'object' &&
        options.flowableOss80Profile.active !== false);

    const modules = [
      createTranslateModule(options.locale),
      groupLabelTranslateModule,
      createFlowableOss80ProfileModule({ active: ossProfileActive }),
      ...(options.additionalModules ?? [])
    ];

    this.modeler = new Modeler({
      container: options.container,
      propertiesPanel: {
        parent: options.propertiesPanelContainer
      },
      additionalModules: modules,
      moddleExtensions: options.moddleExtensions,
      linting: options.linting
    });

    this.attachInternalListeners();
  }

  /** Access underlying bpmn-js / diagram-js services (for advanced extensions). */
  get<T = unknown>(name: string): T {
    this.assertAlive();
    return this.modeler!.get(name);
  }

  getDataProvider<T = unknown>(key: string): T | undefined {
    return this.dataProviders[key] as T | undefined;
  }

  /**
   * Subscribe to editor events. Returns an unsubscribe function.
   *
   * - `changed` — diagram content mutated
   * - `historyChanged` — `{ canUndo, canRedo }`
   * - `selectionChanged` — `{ selection: string[] }`
   * - `import` — `{ warnings, errors }`
   * - `diagnostics` — `{ diagnostics }`
   */
  on(
    event: EditorEvent,
    handler: (payload?: unknown) => void
  ): () => void {
    return this.events.on(event, handler);
  }

  /** Replaces the diagram with a new executable process and empty canvas. */
  async createNewDiagram(options?: CreateNewDiagramOptions): Promise<ImportResult> {
    this.assertAlive();
    const xml = createNewDiagramXML(options ?? {});
    return this.importXML(xml);
  }

  /**
   * Loads BPMN 2.0 XML. On parse failure the previous diagram is restored when possible.
   * Emits advisory warnings from {@link analyzeImportXml} before calling bpmn-js.
   */
  async importXML(xml: string): Promise<ImportResult> {
    this.assertAlive();
    const warnings: Diagnostic[] = [];
    const errors: Diagnostic[] = [];
    const translate = this.modeler!.get<(key: string) => string>('translate');

    let rollbackXml: string | null = null;
    try {
      const saved = await this.modeler!.saveXML({ format: false });
      rollbackXml = saved.xml ?? null;
    } catch {
      rollbackXml = null;
    }

    warnings.push(...analyzeImportXml(xml, translate));

    try {
      const result = await this.modeler!.importXML(xml);
      for (const w of result.warnings ?? []) {
        warnings.push(normalizeImportWarning(w, translate));
      }
      this.dirty = false;
      this.events.emit('import', { warnings, errors });
      this.emitHistoryChanged();
      await this.refreshDiagnostics();
      return { warnings, errors };
    } catch (err) {
      if (rollbackXml) {
        try {
          await this.modeler!.importXML(rollbackXml);
        } catch {
          /* preserve prior failure */
        }
      }
      const message =
        err instanceof Error ? err.message : translate('Failed to import BPMN XML');
      errors.push({ severity: 'error', source: 'import', message });
      this.events.emit('import', { warnings, errors });
      this.emitHistoryChanged();
      await this.refreshDiagnostics();
      return { warnings, errors };
    }
  }

  /** Serializes the current diagram to BPMN 2.0 XML. */
  async exportXML(options?: ExportXMLOptions): Promise<string> {
    this.assertAlive();
    const { xml } = await this.modeler!.saveXML({
      format: options?.format ?? true
    });
    if (!xml) {
      throw new Error('exportXML produced empty result');
    }
    return xml;
  }

  /** Renders the current diagram to an SVG string. */
  async exportSVG(): Promise<string> {
    this.assertAlive();
    const { svg } = await this.modeler!.saveSVG();
    return svg;
  }

  getSelection(): string[] {
    this.assertAlive();
    const selection = this.modeler!.get<{ get(): Array<{ id: string }> }>(
      'selection'
    );
    return selection.get().map((el) => el.id);
  }

  selectElement(id: string | null): void {
    this.assertAlive();
    const selection = this.modeler!.get<{
      select(elements: unknown[] | unknown): void;
    }>('selection');
    const elementRegistry = this.modeler!.get<{
      get(id: string): unknown;
    }>('elementRegistry');

    if (!id) {
      selection.select([]);
      return;
    }

    const element = elementRegistry.get(id);
    if (element) {
      selection.select(element);
    }
  }

  /** Selects an element and zooms the canvas to fit it (e.g. from a diagnostics click handler). */
  focusElement(id: string): void {
    this.assertAlive();
    const elementRegistry = this.modeler!.get<{ get(id: string): unknown }>(
      'elementRegistry'
    );
    const canvas = this.modeler!.get<{
      zoom(type: string | number, center?: string | object): number;
      getGraphics(element: unknown): unknown;
    }>('canvas');

    const element = elementRegistry.get(id);
    if (!element) {
      return;
    }

    this.selectElement(id);
    canvas.zoom('fit-viewport', element);
  }

  undo(): void {
    this.assertAlive();
    const commandStack = this.modeler!.get<{ undo(): void }>('commandStack');
    commandStack.undo();
  }

  redo(): void {
    this.assertAlive();
    const commandStack = this.modeler!.get<{ redo(): void }>('commandStack');
    commandStack.redo();
  }

  canUndo(): boolean {
    this.assertAlive();
    return this.modeler!.get<{ canUndo(): boolean }>('commandStack').canUndo();
  }

  canRedo(): boolean {
    this.assertAlive();
    return this.modeler!.get<{ canRedo(): boolean }>('commandStack').canRedo();
  }

  zoom(level?: number): number {
    this.assertAlive();
    const canvas = this.modeler!.get<{
      zoom(level?: number): number;
    }>('canvas');
    if (level === undefined) {
      return canvas.zoom();
    }
    return canvas.zoom(level);
  }

  fitToView(): void {
    this.assertAlive();
    const canvas = this.modeler!.get<{ zoom(type: string): number }>('canvas');
    canvas.zoom('fit-viewport');
  }

  isDirty(): boolean {
    return this.dirty;
  }

  markClean(): void {
    this.dirty = false;
  }

  /** Runs client lint and configured {@link ExternalValidator}s; returns merged diagnostics. */
  async validate(): Promise<Diagnostic[]> {
    this.assertAlive();
    await this.refreshDiagnostics();
    return [...this.lastDiagnostics];
  }

  getDiagnostics(): Diagnostic[] {
    return [...this.lastDiagnostics];
  }

  /**
   * Tears down the modeler, clears container DOM, and unsubscribes all `on()` listeners.
   * Further method calls throw until a new instance is created.
   */
  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;

    const eventBus = this.modeler?.get<{ off(event: string): void }>('eventBus');
    if (eventBus) {
      // Listeners registered in attachInternalListeners use anonymous fns — destroy modeler.
    }

    this.modeler?.destroy();
    this.modeler = null;
    this.options.container.replaceChildren();
    this.options.propertiesPanelContainer.replaceChildren();
    this.events.clear();
  }

  private assertAlive(): void {
    if (this.destroyed || !this.modeler) {
      throw new Error('FlowableBpmnEditor has been destroyed');
    }
  }

  private attachInternalListeners(): void {
    const eventBus = this.modeler!.get<{
      on(event: string, priority: number, fn: (...args: unknown[]) => void): void;
    }>('eventBus');

    eventBus.on('commandStack.changed', 500, () => {
      this.dirty = true;
      this.events.emit('changed');
      queueMicrotask(() => this.emitHistoryChanged());
      void this.refreshDiagnostics();
    });

    eventBus.on('selection.changed', 500, () => {
      this.events.emit('selectionChanged', { selection: this.getSelection() });
    });
  }

  private emitHistoryChanged(): void {
    this.events.emit('historyChanged', {
      canUndo: this.canUndo(),
      canRedo: this.canRedo()
    });
  }

  private async refreshDiagnostics(): Promise<void> {
    if (!this.modeler) {
      return;
    }

    const elementRegistry = this.modeler.get<{
      getAll(): Array<{
        id: string;
        type: string;
        businessObject: Record<string, unknown>;
      }>;
      get(
        id: string
      ): { id: string; type: string; businessObject: Record<string, unknown> } | undefined;
    }>('elementRegistry');
    const translate = this.modeler.get<{ (t: string): string }>('translate');

    const client = runClientLint({
      elementRegistry,
      translate
    });

    const external: Diagnostic[] = [];
    const validators: ExternalValidator[] =
      this.options.externalValidators ?? [];

    for (const validator of validators) {
      const result = await validator({ get: (name) => this.modeler!.get(name) });
      external.push(...result);
    }

    this.lastDiagnostics = [...client, ...external];
    this.events.emit('diagnostics', { diagnostics: this.lastDiagnostics });
  }
}