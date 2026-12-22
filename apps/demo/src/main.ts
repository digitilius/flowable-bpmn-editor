import { createSampleExtension, mockDirectoryService } from '@flowable-bpmn-editor/sample-extension';
import { FlowableBpmnEditor, type Diagnostic } from '@digitilius/flowable-bpmn-editor';

import { t, type UiLocale } from './i18n.js';
import { SAMPLE_XML, type SampleId } from './samples/index.js';

type EditorMode = 'standard' | 'extended';

interface UiRefs {
  dirtyEl: HTMLElement;
  undoBtn: HTMLButtonElement;
  redoBtn: HTMLButtonElement;
  sampleSelect: HTMLSelectElement;
  modeSelect: HTMLSelectElement;
  langSelect: HTMLSelectElement;
  diagnosticsList: HTMLUListElement;
  fileInput: HTMLInputElement;
}

let locale: UiLocale = 'en';
let mode: EditorMode = 'standard';
let editor: FlowableBpmnEditor | null = null;

const canvasEl = document.createElement('div');
canvasEl.id = 'canvas';

const propertiesEl = document.createElement('div');
propertiesEl.id = 'properties';

const diagnosticsPanel = document.createElement('div');
diagnosticsPanel.id = 'diagnostics';

const app = document.querySelector('#app')!;

function buildShell(): UiRefs {
  const toolbar = document.createElement('div');
  toolbar.className = 'toolbar';

  const btn = (id: string, labelKey: string, className = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.textContent = t(locale, labelKey);
    if (className) {
      b.className = className;
    }
    return b;
  };

  const newBtn = btn('btn-new', 'newProcess', 'primary');
  const openBtn = btn('btn-open', 'openFile');
  const exportXmlBtn = btn('btn-export-xml', 'exportXml');
  const exportSvgBtn = btn('btn-export-svg', 'exportSvg');
  const undoBtn = btn('btn-undo', 'undo') as HTMLButtonElement;
  const redoBtn = btn('btn-redo', 'redo') as HTMLButtonElement;
  const zoomInBtn = btn('btn-zoom-in', 'zoomIn');
  const zoomOutBtn = btn('btn-zoom-out', 'zoomOut');
  const fitBtn = btn('btn-fit', 'fitView');

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.bpmn,.xml,application/xml,text/xml';
  fileInput.className = 'hidden-input';

  const langSelect = document.createElement('select');
  langSelect.id = 'lang-select';
  for (const value of ['en', 'ru'] as UiLocale[]) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = value.toUpperCase();
    langSelect.append(opt);
  }

  const modeSelect = document.createElement('select');
  modeSelect.id = 'mode-select';
  for (const [value, labelKey] of [
    ['standard', 'modeStandard'],
    ['extended', 'modeExtended']
  ] as const) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = t(locale, labelKey);
    modeSelect.append(opt);
  }

  const sampleSelect = document.createElement('select');
  sampleSelect.id = 'sample-select';
  const sampleOptions: Array<[SampleId, string]> = [
    ['simple-approval', 'sampleSimpleApproval'],
    ['automated', 'sampleAutomated'],
    ['call-activity', 'sampleCallActivity'],
    ['extension', 'sampleExtension']
  ];
  for (const [value, labelKey] of sampleOptions) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = t(locale, labelKey);
    sampleSelect.append(opt);
  }

  const dirtyEl = document.createElement('span');
  dirtyEl.className = 'dirty-indicator';
  dirtyEl.id = 'dirty-indicator';

  toolbar.append(
    newBtn,
    openBtn,
    exportXmlBtn,
    exportSvgBtn,
    undoBtn,
    redoBtn,
    zoomOutBtn,
    zoomInBtn,
    fitBtn,
    document.createElement('span').appendChild(langSelect).parentElement!,
    document.createElement('span').appendChild(modeSelect).parentElement!,
    document.createElement('span').appendChild(sampleSelect).parentElement!,
    dirtyEl,
    fileInput
  );

  const main = document.createElement('div');
  main.className = 'main';
  main.append(canvasEl, propertiesEl);

  const diagTitle = document.createElement('h3');
  diagTitle.id = 'diag-title';
  diagTitle.textContent = t(locale, 'diagnostics');

  const diagnosticsList = document.createElement('ul');
  diagnosticsList.id = 'diagnostics-list';
  diagnosticsPanel.append(diagTitle, diagnosticsList);

  app.append(toolbar, main, diagnosticsPanel);

  return {
    dirtyEl,
    undoBtn,
    redoBtn,
    sampleSelect,
    modeSelect,
    langSelect,
    diagnosticsList,
    fileInput
  };
}

function renderDiagnostics(list: HTMLUListElement, diagnostics: Diagnostic[]) {
  list.replaceChildren();
  if (!diagnostics.length) {
    const li = document.createElement('li');
    li.className = 'severity-info model-level';
    li.textContent = locale === 'ru' ? 'Нет проблем' : 'No issues';
    list.append(li);
    return;
  }

  for (const d of diagnostics) {
    const li = document.createElement('li');
    li.className = `severity-${d.severity}`;
    li.textContent = `[${d.source}] ${d.message}${d.elementId ? ` (${d.elementId})` : ''}`;
    if (d.elementId) {
      li.dataset.elementId = d.elementId;
    }
    list.append(li);
  }
}

function refreshDirtyIndicator(el: HTMLElement) {
  el.textContent = editor?.isDirty()
    ? t(locale, 'dirtyModified')
    : t(locale, 'dirtyClean');
  el.classList.toggle('is-dirty', !!editor?.isDirty());
}

function refreshHistoryButtons(undoBtn: HTMLButtonElement, redoBtn: HTMLButtonElement) {
  undoBtn.disabled = !editor?.canUndo();
  redoBtn.disabled = !editor?.canRedo();
}

function destroyEditor() {
  editor?.destroy();
  editor = null;
}

async function mountEditor(refs: UiRefs) {
  destroyEditor();

  const extension =
    mode === 'extended'
      ? createSampleExtension({
          getDirectory: () => mockDirectoryService
        })
      : null;

  const instance = new FlowableBpmnEditor({
    container: canvasEl,
    propertiesPanelContainer: propertiesEl,
    locale,
    additionalModules: extension?.additionalModules,
    moddleExtensions: extension?.moddleExtensions,
    dataProviders:
      mode === 'extended'
        ? { directory: mockDirectoryService }
        : undefined
  });
  editor = instance;
  (window as unknown as { __demoEditor?: FlowableBpmnEditor }).__demoEditor = instance;

  const onHistoryRefresh = () => {
    refreshDirtyIndicator(refs.dirtyEl);
    refreshHistoryButtons(refs.undoBtn, refs.redoBtn);
  };

  editor.on('changed', onHistoryRefresh);
  editor.on('historyChanged', onHistoryRefresh);

  const eventBus = instance.get<{
    on(event: string, priority: number, fn: () => void): void;
  }>('eventBus');
  eventBus.on('commandStack.changed', 2000, onHistoryRefresh);

  editor.on('diagnostics', (payload) => {
    const diagnostics = (payload as { diagnostics: Diagnostic[] }).diagnostics;
    renderDiagnostics(refs.diagnosticsList, diagnostics);
  });

  const sampleId = refs.sampleSelect.value as SampleId;
  await loadSample(sampleId, refs);

  refreshHistoryButtons(refs.undoBtn, refs.redoBtn);
}

function relabelUi(refs: UiRefs) {
  const map: Array<[string, string]> = [
    ['btn-new', 'newProcess'],
    ['btn-open', 'openFile'],
    ['btn-export-xml', 'exportXml'],
    ['btn-export-svg', 'exportSvg'],
    ['btn-undo', 'undo'],
    ['btn-redo', 'redo'],
    ['btn-zoom-in', 'zoomIn'],
    ['btn-zoom-out', 'zoomOut'],
    ['btn-fit', 'fitView']
  ];
  for (const [id, key] of map) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = t(locale, key);
    }
  }

  const diagTitle = document.getElementById('diag-title');
  if (diagTitle) {
    diagTitle.textContent = t(locale, 'diagnostics');
  }

  refs.modeSelect.options[0]!.text = t(locale, 'modeStandard');
  refs.modeSelect.options[1]!.text = t(locale, 'modeExtended');

  const sampleKeys: Array<[SampleId, string]> = [
    ['simple-approval', 'sampleSimpleApproval'],
    ['automated', 'sampleAutomated'],
    ['call-activity', 'sampleCallActivity'],
    ['extension', 'sampleExtension']
  ];
  [...refs.sampleSelect.options].forEach((opt, i) => {
    opt.text = t(locale, sampleKeys[i]![1]);
  });
}

async function loadSample(id: SampleId, refs: UiRefs) {
  if (!editor) {
    return;
  }
  await editor.importXML(SAMPLE_XML[id]);
  editor.markClean();
  refreshDirtyIndicator(refs.dirtyEl);
  void editor.validate();
}

const refs = buildShell();

void mountEditor(refs);

document.getElementById('btn-new')!.addEventListener('click', async () => {
  await editor?.createNewDiagram();
  editor?.markClean();
  refreshDirtyIndicator(refs.dirtyEl);
});

document.getElementById('btn-open')!.addEventListener('click', () => {
  refs.fileInput.click();
});

refs.fileInput.addEventListener('change', async () => {
  const file = refs.fileInput.files?.[0];
  refs.fileInput.value = '';
  if (!file || !editor) {
    return;
  }
  const text = await file.text();
  await editor.importXML(text);
  editor.markClean();
  refreshDirtyIndicator(refs.dirtyEl);
});

document.getElementById('btn-export-xml')!.addEventListener('click', async () => {
  if (!editor) {
    return;
  }
  const xml = await editor.exportXML();
  const blob = new Blob([xml], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'diagram.bpmn';
  a.click();
  URL.revokeObjectURL(url);
  editor.markClean();
  refreshDirtyIndicator(refs.dirtyEl);
});

document.getElementById('btn-export-svg')!.addEventListener('click', async () => {
  if (!editor) {
    return;
  }
  const svg = await editor.exportSVG();
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'diagram.svg';
  a.click();
  URL.revokeObjectURL(url);
});

refs.undoBtn.addEventListener('click', () => editor?.undo());
refs.redoBtn.addEventListener('click', () => editor?.redo());

document.getElementById('btn-zoom-in')!.addEventListener('click', () => {
  if (!editor) {
    return;
  }
  editor.zoom(editor.zoom() * 1.1);
});

document.getElementById('btn-zoom-out')!.addEventListener('click', () => {
  if (!editor) {
    return;
  }
  editor.zoom(editor.zoom() / 1.1);
});

document.getElementById('btn-fit')!.addEventListener('click', () => editor?.fitToView());

refs.sampleSelect.addEventListener('change', () => {
  void loadSample(refs.sampleSelect.value as SampleId, refs);
});

refs.modeSelect.addEventListener('change', async () => {
  mode = refs.modeSelect.value as EditorMode;
  await mountEditor(refs);
});

refs.langSelect.addEventListener('change', async () => {
  locale = refs.langSelect.value as UiLocale;
  relabelUi(refs);
  await mountEditor(refs);
});

refs.diagnosticsList.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const id = target.closest('li')?.dataset.elementId;
  if (id) {
    editor?.focusElement(id);
  }
});