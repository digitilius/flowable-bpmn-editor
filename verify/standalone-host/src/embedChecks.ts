import { FlowableBpmnEditor } from '@digitilius/flowable-bpmn-editor';

export interface EmbedCheckResult {
  ok: boolean;
  error?: string;
  details?: Record<string, unknown>;
}

export async function runSingleEmbedCheck(
  canvas: HTMLElement,
  properties: HTMLElement
): Promise<EmbedCheckResult> {
  const editor = new FlowableBpmnEditor({
    container: canvas,
    propertiesPanelContainer: properties
  });

  try {
    const imp = await editor.createNewDiagram({
      processId: 'embedSingle',
      processName: 'Embed single'
    });
    if (imp.errors.length) {
      return { ok: false, error: 'import errors', details: { imp } };
    }

    const hasLogo = Boolean(canvas.querySelector('.bjs-powered-by'));
    const xml = await editor.exportXML({ format: false });
    const svg = await editor.exportSVG();

    editor.get<{ updateProperties: (el: unknown, p: object) => void }>('modeling').updateProperties(
      editor.get<{ get: (id: string) => unknown }>('elementRegistry').get('embedSingle'),
      { name: 'Edited' }
    );
    if (!editor.canUndo()) {
      return { ok: false, error: 'undo unavailable after edit' };
    }
    editor.undo();

    if (!hasLogo || !xml.includes('embedSingle') || !svg.includes('<svg')) {
      return {
        ok: false,
        error: 'lifecycle export/logo check failed',
        details: { hasLogo, xmlSnippet: xml.slice(0, 200) }
      };
    }

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    editor.destroy();
  }
}

export async function runTwoInstanceIsolationCheck(
  mountA: { canvas: HTMLElement; properties: HTMLElement },
  mountB: { canvas: HTMLElement; properties: HTMLElement }
): Promise<EmbedCheckResult> {
  const e1 = new FlowableBpmnEditor({
    container: mountA.canvas,
    propertiesPanelContainer: mountA.properties
  });
  const e2 = new FlowableBpmnEditor({
    container: mountB.canvas,
    propertiesPanelContainer: mountB.properties
  });

  try {
    await e1.createNewDiagram({ processId: 'editorA', processName: 'Editor A' });
    await e2.createNewDiagram({ processId: 'editorB', processName: 'Editor B' });

    const startB = e2
      .get<{ getAll: () => Array<{ id: string; type: string }> }>('elementRegistry')
      .getAll()
      .find((el) => el.type === 'bpmn:StartEvent');
    if (!startB) {
      return { ok: false, error: 'editor B missing start event' };
    }

    e2.selectElement(startB.id);
    await new Promise((r) => setTimeout(r, 150));

    const panelBHasSelection = mountB.properties.querySelector('.bio-properties-panel');
    const panelAText = mountA.properties.textContent ?? '';
    if (e1.getSelection().length > 0) {
      return { ok: false, error: 'selection leaked to editor A' };
    }
    if (!panelBHasSelection || panelAText.includes('Editor B')) {
      return {
        ok: false,
        error: 'properties panel not isolated',
        details: { panelAText: panelAText.slice(0, 120) }
      };
    }

    const modeling = e1.get<{ updateProperties: (el: unknown, p: object) => void }>('modeling');
    modeling.updateProperties(
      e1.get<{ get: (id: string) => unknown }>('elementRegistry').get('editorA'),
      { name: 'Only A' }
    );

    if (!e1.canUndo() || e2.canUndo()) {
      return { ok: false, error: 'command stacks are not independent' };
    }

    e1.undo();
    const xmlBBefore = await e2.exportXML({ format: false });

    e1.destroy();
    if (mountA.canvas.children.length > 0) {
      return { ok: false, error: 'editor A DOM not cleared on destroy' };
    }

    e2.get<{ updateProperties: (el: unknown, p: object) => void }>('modeling').updateProperties(
      e2.get<{ get: (id: string) => unknown }>('elementRegistry').get('editorB'),
      { name: 'B alive' }
    );

    const xmlB = await e2.exportXML({ format: false });
    if (!xmlBBefore.includes('editorB') || !xmlB.includes('editorB') || xmlB.includes('editorA')) {
      return { ok: false, error: 'editor B model affected by A', details: { xmlB } };
    }

    e2.destroy();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    try {
      e1.destroy();
    } catch {
      /* noop */
    }
    try {
      e2.destroy();
    } catch {
      /* noop */
    }
  }
}