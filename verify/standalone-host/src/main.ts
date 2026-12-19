import './styles.css';

import { runSingleEmbedCheck, runTwoInstanceIsolationCheck } from './embedChecks.js';

const app = document.getElementById('app')!;
const modeLabel = document.getElementById('mode-label')!;
const twoMode = location.hash === '#two';

function createMount(label: string): { wrap: HTMLElement; canvas: HTMLElement; properties: HTMLElement } {
  const wrap = document.createElement('section');
  wrap.className = 'instance';
  wrap.innerHTML = `<h2>${label}</h2>`;

  const row = document.createElement('div');
  row.className = 'editor-row';

  const canvas = document.createElement('div');
  canvas.className = 'canvas';
  const properties = document.createElement('div');
  properties.className = 'properties';

  row.append(canvas, properties);
  wrap.append(row);
  return { wrap, canvas, properties };
}

if (twoMode) {
  modeLabel.textContent = '(two-instance visual check)';
  app.className = 'layout-two';
  const a = createMount('Editor A');
  const b = createMount('Editor B');
  app.append(a.wrap, b.wrap);
} else {
  modeLabel.textContent = '(single instance)';
  app.className = 'layout-single';
  const single = createMount('Editor');
  app.append(single.wrap);
}

const api = {
  runSingleEmbedCheck,
  runTwoInstanceIsolationCheck,
  getTwoMounts(): {
    a: { canvas: HTMLElement; properties: HTMLElement };
    b: { canvas: HTMLElement; properties: HTMLElement };
  } | null {
    if (!twoMode) {
      return null;
    }
    const canvases = Array.from(document.querySelectorAll<HTMLElement>('.canvas'));
    const panels = Array.from(document.querySelectorAll<HTMLElement>('.properties'));
    if (canvases.length < 2 || panels.length < 2) {
      return null;
    }
    return {
      a: { canvas: canvases[0]!, properties: panels[0]! },
      b: { canvas: canvases[1]!, properties: panels[1]! }
    };
  },
  getSingleMount(): { canvas: HTMLElement; properties: HTMLElement } | null {
    if (twoMode) {
      return null;
    }
    const canvas = document.querySelector<HTMLElement>('.canvas');
    const properties = document.querySelector<HTMLElement>('.properties');
    if (!canvas || !properties) {
      return null;
    }
    return { canvas, properties };
  }
};

(window as unknown as { __embedHost: typeof api }).__embedHost = api;