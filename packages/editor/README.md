# Flowable BPMN Editor

> **Status:** v0.1 (Stage 3) — typed public API, npm-packable editor library, offline demo stand, standalone embed verification, and Flowable Open Source **8.0.0** Java compatibility harness.

Embeddable JavaScript/TypeScript library for creating and editing **executable BPMN 2.0** models targeting **Flowable Open Source 8.0.0**. The editor is built on [bpmn.io](https://bpmn.io) (`bpmn-js`, `diagram-js`, `bpmn-moddle`) and the pinned [`@jylups/*`](https://www.npmjs.com/org/jylups) Flowable integration packages. The **bpmn.io “Powered by” logo** must remain visible in embedded UIs per the upstream license.

**npm package:** [`@digitilius/flowable-bpmn-editor`](https://www.npmjs.com/package/@digitilius/flowable-bpmn-editor) (Apache-2.0). `prepublishOnly` runs `build` and `typecheck` before publish.

**Extensibility:** See **[docs/extensibility.md](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/extensibility.md)** for properties panel customization, custom moddle namespaces, palette entries, undoable edits, validators, and translations (with `packages/sample-extension` as the reference implementation).

## Repository layout

| Path | Description |
|------|-------------|
| `packages/editor` | npm library `@digitilius/flowable-bpmn-editor` (framework-agnostic; no Jmix/Spring/backend code) |
| `packages/sample-extension` | Reference custom extension (moddle, properties panel, palette, cleanup behavior) |
| `apps/demo` | Offline Vite demo (EN/RU chrome, Standard vs Extended, sample processes) |
| `verify/standalone-host` | Minimal host **outside** npm workspaces — proves consumption from a packed tarball |
| `compat/flowable-8` | Gradle + JUnit 5 tests against Flowable **8.0.0** |
| `compat/export` | Playwright export harness feeding Java round-trip tests |
| `docs/` | [**Extensibility guide**](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/extensibility.md), [compatibility matrix](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/flowable-8.0.0-compatibility.md), [OSS 8.0.0 panel profile](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/flowable-oss-8.0.0-profile.md) |

## Requirements

- Node.js **20+** (24+ recommended; `@jylups/flowable-bpmn-js` declares Node ≥ 24)
- npm **10+**
- JDK **21+** (Temurin) for `test:compat`

## Quick start (demo stand)

```bash
git clone https://github.com/digitilius/flowable-bpmn-editor.git
cd flowable-bpmn-editor
npm install
npm run demo
```

Open the URL from Vite (default `http://127.0.0.1:5173`). Everything runs **offline** — no account, database, or Flowable engine required.

The demo toolbar supports: new/open process, export BPMN XML / SVG, undo/redo, zoom, fit-to-view, dirty state, **EN / RU** (demo UI + editor `locale`), **Standard** vs **Extended (sample extension)** (recreates the editor), built-in sample processes, and a diagnostics list (click rows with element ids to focus the canvas).

## Installing the library (integration guide)

```bash
npm install @digitilius/flowable-bpmn-editor
```

Your app must also resolve the same pinned `@jylups/*` versions as this repo (they are **dependencies** of `@digitilius/flowable-bpmn-editor`, not bundled). Root `overrides` in this monorepo keep a single copy of `bpmn-js`, `diagram-js`, `bpmn-moddle`, and properties-panel packages.

### JavaScript / TypeScript and CSS

```ts
import { FlowableBpmnEditor } from '@digitilius/flowable-bpmn-editor';
import '@digitilius/flowable-bpmn-editor/styles.css';

const canvas = document.getElementById('canvas')!;
const properties = document.getElementById('properties')!;

const editor = new FlowableBpmnEditor({
  container: canvas,
  propertiesPanelContainer: properties,
  locale: 'en',
  // flowableOss80Profile: true is the default (see docs/flowable-oss-8.0.0-profile.md)
});

await editor.createNewDiagram({ processId: 'orderProcess', processName: 'Order' });
```

### Create / destroy lifecycle

```ts
const editor = new FlowableBpmnEditor({ container, propertiesPanelContainer });
await editor.createNewDiagram();

// … host UI wires toolbar to editor.undo(), editor.redo(), exportXML(), etc.

editor.destroy(); // clears containers and tears down listeners; further calls throw
```

Multiple instances on one page are supported. Each instance needs its own container pair. Automated checks ensure undo stacks, selection, and properties panels do not leak between instances ([`test:embed`](#verification-suites)).

### Import / export BPMN XML and SVG

```ts
const { warnings, errors } = await editor.importXML(xmlString);
if (errors.length) {
  /* previous diagram restored when possible; see ImportResult */
}

const formatted = await editor.exportXML({ format: true });
const compact = await editor.exportXML({ format: false });
const svg = await editor.exportSVG();
```

Failed imports roll back to the last saved diagram when possible; pre-import XML analysis adds advisory warnings (Activiti namespace, missing DI, etc.).

### Undo / redo and dirty state

```ts
editor.on('historyChanged', ({ canUndo, canRedo }) => {
  undoBtn.disabled = !canUndo;
  redoBtn.disabled = !canRedo;
});

editor.on('changed', () => showDirty(editor.isDirty()));
editor.undo();
editor.redo();
editor.markClean();
```

### Diagnostics and focusing elements

```ts
editor.on('diagnostics', ({ diagnostics }) => renderList(diagnostics));

for (const d of await editor.validate()) {
  if (d.elementId) {
    // click handler:
    editor.focusElement(d.elementId);
  }
}
```

### Async host server validator

```ts
import type { ExternalValidator } from '@digitilius/flowable-bpmn-editor';

const serverRules: ExternalValidator = async ({ get }) => {
  const registry = get<{ getAll: () => { id: string }[] }>('elementRegistry');
  // call your API, then return Diagnostics with optional elementId
  return registry.getAll().length < 2
    ? [{ severity: 'warning', source: 'external', message: 'Add more tasks' }]
    : [];
};

const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  externalValidators: [serverRules]
});
```

### Locale (`en` / `ru`)

```ts
const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  locale: 'ru'
  // or: locale: { locale: 'ru', translations: { 'Custom key': '…' } }
});
```

Russian covers demo chrome plus editor/properties panel strings (see `packages/editor/src/locale/panel.ru.json`).

### Flowable OSS 8.0.0 properties profile

By default, commercial/optional-module property groups are hidden in the panel while XML round-trip preserves attributes. See [docs/flowable-oss-8.0.0-profile.md](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/flowable-oss-8.0.0-profile.md).

```ts
import {
  FlowableBpmnEditor,
  createFlowableOss80ProfileModule,
  FLOWABLE_OSS_80_HIDDEN_GROUP_IDS
} from '@digitilius/flowable-bpmn-editor';

const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  flowableOss80Profile: { active: true } // default
  // flowableOss80Profile: false — show all jylups groups
});
```

Advanced: mount `createFlowableOss80ProfileModule` yourself via `additionalModules` when composing custom module stacks.

### Advanced extensions (`get`, modules, moddle)

```ts
const modeling = editor.get<{ updateProperties: (el: unknown, p: object) => void }>('modeling');
editor.getDataProvider('directory'); // from dataProviders option

const editor2 = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  additionalModules: [/* didi modules */],
  moddleExtensions: { myNs: myDescriptor }
});
```

Stable Flowable panel group ids: `FLOWABLE_PROPERTY_GROUPS` in the package exports.

## Supported capabilities and v0.1 limits

**In scope for v0.1**

- Executable BPMN editing for Flowable OSS **8.0.0** with jylups modeler + properties panel
- Client lint, import analysis warnings, external validators
- EN/RU editor UI strings and OSS panel profile
- Sample extension patterns and Java compatibility corpus

**Explicit non-goals / limitations**

- No embedded Flowable engine, deployment UI, or authentication
- Optional commercial Flowable modules and some BPMN constructs are documented as gaps — see [docs/flowable-8.0.0-compatibility.md](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/flowable-8.0.0-compatibility.md)
- CMMN/DMN editors, collaborative editing, and server-side save are out of scope for v0.1

## Writing a custom application extension

Full guide: **[docs/extensibility.md](https://github.com/digitilius/flowable-bpmn-editor/blob/main/docs/extensibility.md)** (properties panel providers, palette, moddle, undo/cleanup, `externalValidators`, locale).

Study `packages/sample-extension` end to end. Typical steps:

1. **Custom moddle namespace** — add `src/moddle/app.json` and register via `moddleExtensions: { app: descriptor }`.
2. **Properties panel group** — implement a `propertiesPanel` provider (see `DirectoryAssignmentProvider.ts`) and register it as a `didi` module.
3. **Palette entry** — `palette.registerProvider` (`AppPaletteProvider.ts`) creating shapes via `elementFactory` + `create.start`.
4. **Atomic updates** — use injected `commandStack` / `modeling` services instead of mutating business objects directly.
5. **Cleanup on replace** — listen for element replacement and strip custom attributes (`AppCleanupBehavior.ts`).
6. **Host data** — pass `dataProviders` / factories so the extension can call your directory or REST APIs.

```ts
import { createSampleExtension, mockDirectoryService } from '@flowable-bpmn-editor/sample-extension';
import { FlowableBpmnEditor } from '@digitilius/flowable-bpmn-editor';

const ext = createSampleExtension({
  getDirectory: () => mockDirectoryService
});

const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  additionalModules: ext.additionalModules,
  moddleExtensions: ext.moddleExtensions,
  dataProviders: { directory: mockDirectoryService }
});
```

(`@flowable-bpmn-editor/sample-extension` is a workspace package for demonstration; it is not part of the published editor tarball.)

## Verification suites

From the repository root after `npm install`:

| Command | What it checks |
|---------|----------------|
| `npm run typecheck` | TypeScript across workspaces |
| `npm run build` | Library + demo production builds (including `dist/style.css`) |
| `npm test` | Vitest unit tests + editor Playwright harness |
| `npm run test:e2e` | Demo stand browser smoke tests |
| `npm run test:embed` | `npm pack` on `packages/editor`, install into `verify/standalone-host`, build, two-instance isolation E2E |
| `npm run test:compat` | Export demo BPMN via editor, then Flowable **8.0.0** Gradle tests |

Visual two-instance layout (manual): run `verify/standalone-host` after installing a packed tarball (`npm run test:embed` does this automatically), then open `/#two`.

CI runs the same commands on push/PR to `main` (see `.github/workflows/ci.yml`).

## Pinned dependency versions

Exact `@jylups/*` versions (do not duplicate or override casually):

| Package | Version |
|---------|---------|
| `@jylups/flowable-bpmn-js` | **0.1.3** |
| `@jylups/flowable-bpmn-moddle` | **0.1.1** |
| `@jylups/flowable-bpmn-js-behaviors` | **0.1.0** |
| `@jylups/bpmn-js-properties-panel-flowable` | **0.1.0** |

Shared bpmn.io stack versions are pinned at the repo root (`bpmn-js`, `diagram-js`, `bpmn-js-properties-panel`, `@bpmn-io/properties-panel`).

## Third-party licenses and bpmn.io branding

This project bundles and depends on **bpmn.io** open-source components. Preserve all **LICENSE** and notice files from dependencies. Do **not** hide or remove the **bpmn.io** “Powered by” badge rendered on the diagram canvas (`.bjs-powered-by`). Flowable and `@jylups/*` packages carry their own licenses.

## License

Copyright 2026 Digitilius. Released under the [Apache License 2.0](https://github.com/digitilius/flowable-bpmn-editor/blob/main/LICENSE). See [NOTICE](https://github.com/digitilius/flowable-bpmn-editor/blob/main/NOTICE) for third-party attributions (bpmn.io, `@jylups/*`, Flowable compatibility corpus). Demo and compatibility corpora may include third-party sample BPMN with notices under `compat/flowable-8/src/test/resources/corpus/`.