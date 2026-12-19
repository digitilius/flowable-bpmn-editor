import { createSampleExtension, mockDirectoryService } from '@flowable-bpmn-editor/sample-extension';
import { FlowableBpmnEditor } from '../../src/FlowableBpmnEditor.js';

export interface HarnessResult {
  ok: boolean;
  error?: string;
  details?: Record<string, unknown>;
}

async function runCoreLifecycle(): Promise<HarnessResult> {
  const canvas = document.getElementById('canvas')!;
  const properties = document.getElementById('properties')!;

  const editor = new FlowableBpmnEditor({ container: canvas, propertiesPanelContainer: properties });
  try {
    const imp = await editor.createNewDiagram({ processId: 'harnessProcess', processName: 'Harness' });
    if (imp.errors.length) {
      return { ok: false, error: 'createNewDiagram errors', details: { imp } };
    }

    const xml = await editor.exportXML({ format: false });
    if (!xml.includes('isExecutable="true"') || !xml.includes('startEvent')) {
      return { ok: false, error: 'executable/start missing', details: { xml } };
    }

    const svg = await editor.exportSVG();
    if (!svg.includes('<svg')) {
      return { ok: false, error: 'invalid svg' };
    }

    editor.markClean();
    const modeling = editor.get<{ updateProperties: (el: unknown, p: object) => void }>('modeling');
    const process = editor.get<{ get: (id: string) => unknown }>('elementRegistry').get('harnessProcess');
    modeling.updateProperties(process, { name: 'Renamed' });
    if (!editor.isDirty() || !editor.canUndo()) {
      return { ok: false, error: 'dirty/undo state' };
    }
    editor.undo();

    const start = editor
      .get<{ getAll: () => Array<{ id: string; type: string }> }>('elementRegistry')
      .getAll()
      .find((e) => e.type === 'bpmn:StartEvent');
    if (!start) {
      return { ok: false, error: 'no start event element' };
    }
    editor.selectElement(start.id);
    if (!editor.getSelection().includes(start.id)) {
      return { ok: false, error: 'selection failed' };
    }

    const hasBpmnLogo = Boolean(canvas.querySelector('.bjs-powered-by'));
    editor.destroy();
    if (!hasBpmnLogo) {
      return { ok: false, error: 'bpmn.io logo not visible' };
    }
    return { ok: true };
  } catch (error) {
    editor.destroy();
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function runTwoInstances(): Promise<HarnessResult> {
  const c1 = document.createElement('div');
  c1.style.cssText = 'width:480px;height:420px';
  c1.dataset.editor = 'a';
  const p1 = document.createElement('div');
  p1.dataset.panel = 'a';
  const c2 = document.createElement('div');
  c2.style.cssText = 'width:480px;height:420px';
  c2.dataset.editor = 'b';
  const p2 = document.createElement('div');
  p2.dataset.panel = 'b';
  document.body.append(c1, p1, c2, p2);

  const e1 = new FlowableBpmnEditor({ container: c1, propertiesPanelContainer: p1 });
  const e2 = new FlowableBpmnEditor({ container: c2, propertiesPanelContainer: p2, locale: 'ru' });

  try {
    await e1.createNewDiagram({ processId: 'editorA', processName: 'Editor A' });
    await e2.createNewDiagram({ processId: 'editorB', processName: 'Editor B' });

    const startB = e2
      .get<{ getAll: () => Array<{ id: string; type: string }> }>('elementRegistry')
      .getAll()
      .find((el) => el.type === 'bpmn:StartEvent');
    if (!startB) {
      return { ok: false, error: 'editor B missing start' };
    }

    e2.selectElement(startB.id);
    if (!e2.getSelection().includes(startB.id) || e1.getSelection().length > 0) {
      return { ok: false, error: 'selection leaked across instances' };
    }

    const modeling = e1.get<{ updateProperties: (el: unknown, p: object) => void }>('modeling');
    const processA = e1.get<{ get: (id: string) => unknown }>('elementRegistry').get('editorA');
    modeling.updateProperties(processA, { name: 'Mutated in A only' });

    if (!e1.canUndo() || e2.canUndo()) {
      return { ok: false, error: 'undo stack shared or missing after edit in A' };
    }

    e1.undo();
    if (e1.canUndo() || e2.canUndo()) {
      return { ok: false, error: 'undo in A affected B history' };
    }

    const xmlBBeforeDestroy = await e2.exportXML({ format: false });
    if (!xmlBBeforeDestroy.includes('editorB')) {
      return { ok: false, error: 'editor B model changed when editing A' };
    }

    e1.destroy();
    if (c1.children.length > 0) {
      return { ok: false, error: 'destroy did not clear editor A DOM' };
    }

    e2
      .get<{ updateProperties: (el: unknown, p: object) => void }>('modeling')
      .updateProperties(
        e2.get<{ get: (id: string) => unknown }>('elementRegistry').get('editorB'),
        { name: 'B still works after A destroyed' }
      );

    const xmlB = await e2.exportXML({ format: false });
    const svgB = await e2.exportSVG();
  if (!xmlB.includes('editorB') || !svgB.includes('<svg')) {
      return { ok: false, error: 'editor B broken after destroying A', details: { xmlB } };
    }

    e2.destroy();
    return { ok: true };
  } catch (error) {
    e1.destroy();
    e2.destroy();
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    c1.remove();
    p1.remove();
    c2.remove();
    p2.remove();
  }
}

async function runExtension(): Promise<HarnessResult> {
  const canvas = document.createElement('div');
  canvas.style.cssText = 'width:900px;height:600px';
  const properties = document.createElement('div');
  document.body.append(canvas, properties);

  const ext = createSampleExtension({ getDirectory: () => mockDirectoryService });
  const editor = new FlowableBpmnEditor({
    container: canvas,
    propertiesPanelContainer: properties,
    additionalModules: ext.additionalModules,
    moddleExtensions: ext.moddleExtensions
  });

  const xmlIn = `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:flowable="http://flowable.org/bpmn" xmlns:app="http://flowable-bpmn-editor.example/app" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:omgdc="http://www.omg.org/spec/DD/20100524/DC" xmlns:omgdi="http://www.omg.org/spec/DD/20100524/DI" targetNamespace="http://www.flowable.org/processdef">
  <process id="ext" isExecutable="true"><startEvent id="s"/><userTask id="t" app:directoryUserId="jdoe" flowable:assignee="\${jdoe}"/><endEvent id="e"/><sequenceFlow sourceRef="s" targetRef="t"/><sequenceFlow sourceRef="t" targetRef="e"/></process>
  <bpmndi:BPMNDiagram><bpmndi:BPMNPlane bpmnElement="ext"><bpmndi:BPMNShape bpmnElement="s"><omgdc:Bounds x="80" y="100" width="36" height="36"/></bpmndi:BPMNShape><bpmndi:BPMNShape bpmnElement="t"><omgdc:Bounds x="180" y="78" width="100" height="80"/></bpmndi:BPMNShape><bpmndi:BPMNShape bpmnElement="e"><omgdc:Bounds x="330" y="100" width="36" height="36"/></bpmndi:BPMNShape></bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</definitions>`;

  await editor.importXML(xmlIn);
  const palette = editor.get<{ getEntries: () => Record<string, unknown> }>('palette');
  if (!palette.getEntries()['create.app-notification-task']) {
    editor.destroy();
    return { ok: false, error: 'palette extension missing' };
  }

  const xmlOut = await editor.exportXML({ format: false });
  editor.destroy();
  canvas.remove();
  properties.remove();

  if (!xmlOut.includes('app:directoryUserId')) {
    return { ok: false, error: 'app attrs missing in export', details: { xmlOut } };
  }

  return { ok: true };
}

async function runRussianPropertiesPanel(): Promise<HarnessResult> {
  const canvas = document.createElement('div');
  canvas.style.cssText = 'width:900px;height:600px';
  const properties = document.createElement('div');
  document.body.append(canvas, properties);

  const editor = new FlowableBpmnEditor({
    container: canvas,
    propertiesPanelContainer: properties,
    locale: 'ru'
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:flowable="http://flowable.org/bpmn" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:omgdc="http://www.omg.org/spec/DD/20100524/DC" targetNamespace="http://www.flowable.org/processdef">
  <process id="ruHarness" isExecutable="true">
    <startEvent id="start"/>
    <userTask id="task" name="Review" flowable:assignee="kermit"/>
    <serviceTask id="service" flowable:expression="\${true}"/>
    <exclusiveGateway id="gw"/>
    <callActivity id="call" calledElement="child"/>
    <endEvent id="end"/>
    <sequenceFlow id="f1" sourceRef="start" targetRef="task"/>
    <sequenceFlow id="f2" sourceRef="task" targetRef="service"/>
    <sequenceFlow id="f3" sourceRef="service" targetRef="gw"/>
    <sequenceFlow id="f4" sourceRef="gw" targetRef="call"/>
    <sequenceFlow id="f5" sourceRef="call" targetRef="end"/>
  </process>
  <bpmndi:BPMNDiagram><bpmndi:BPMNPlane bpmnElement="ruHarness">
    <bpmndi:BPMNShape bpmnElement="start"><omgdc:Bounds x="80" y="120" width="36" height="36"/></bpmndi:BPMNShape>
    <bpmndi:BPMNShape bpmnElement="task"><omgdc:Bounds x="180" y="98" width="100" height="80"/></bpmndi:BPMNShape>
    <bpmndi:BPMNShape bpmnElement="service"><omgdc:Bounds x="330" y="98" width="100" height="80"/></bpmndi:BPMNShape>
    <bpmndi:BPMNShape bpmnElement="gw" isMarkerVisible="true"><omgdc:Bounds x="480" y="113" width="50" height="50"/></bpmndi:BPMNShape>
    <bpmndi:BPMNShape bpmnElement="call"><omgdc:Bounds x="580" y="98" width="100" height="80"/></bpmndi:BPMNShape>
    <bpmndi:BPMNShape bpmnElement="end"><omgdc:Bounds x="730" y="120" width="36" height="36"/></bpmndi:BPMNShape>
  </bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</definitions>`;

  await editor.importXML(xml);

  const readLabels = () =>
  Array.from(properties.querySelectorAll('.bio-properties-panel-group-header-title'))
      .map((el) => el.textContent?.trim())
      .filter(Boolean) as string[];

  const checks: Array<{ id: string; mustInclude: string }> = [
    { id: 'task', mustInclude: 'Назначение' },
    { id: 'service', mustInclude: 'Реализация' },
    { id: 'gw', mustInclude: 'Общие' },
    { id: 'call', mustInclude: 'Вызываемый' }
  ];

  for (const { id, mustInclude } of checks) {
    editor.focusElement(id);
  for (let attempt = 0; attempt < 30; attempt++) {
      await new Promise((r) => setTimeout(r, 100));
      const labels = readLabels();
      if (labels.some((l) => l.includes(mustInclude))) {
        break;
      }
      if (attempt === 29) {
        editor.destroy();
        return {
          ok: false,
          error: `missing RU label ${mustInclude} for ${id}`,
          details: { labels, selection: editor.getSelection() }
        };
      }
    }
    const labels = readLabels();
    if (labels.some((l) => /^(Documentation|Process|Assignment|General|Form|Task)$/u.test(l))) {
      editor.destroy();
      return { ok: false, error: 'untranslated English group header', details: { labels } };
    }
  }

  editor.destroy();
  return { ok: true };
}

async function runImportRollback(): Promise<HarnessResult> {
  const canvas = document.createElement('div');
  canvas.style.cssText = 'width:400px;height:400px';
  const properties = document.createElement('div');
  document.body.append(canvas, properties);

  const editor = new FlowableBpmnEditor({ container: canvas, propertiesPanelContainer: properties });
  await editor.createNewDiagram({ processId: 'rollbackTest' });
  const before = await editor.exportXML({ format: false });

  const bad = '<not-valid-xml';
  const result = await editor.importXML(bad);
  const after = await editor.exportXML({ format: false });

  editor.destroy();
  if (!result.errors.length) {
    return { ok: false, error: 'expected import errors' };
  }
  if (!after.includes('rollbackTest')) {
    return { ok: false, error: 'model corrupted after failed import', details: { before, after } };
  }
  return { ok: true };
}

const api = {
  runCoreLifecycle,
  runTwoInstances,
  runExtension,
  runRussianPropertiesPanel,
  runImportRollback
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).__harness = api;