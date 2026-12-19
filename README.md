# Flowable BPMN Editor

> **Status:** **Stage 2 (v0.1 functional completeness)** — embeddable editor library, demo stand, RU localization, OSS 8.0.0 panel profile, and Flowable **8.0.0** Java compatibility harness with [compatibility matrix](docs/flowable-8.0.0-compatibility.md).

Embeddable JavaScript/TypeScript library for creating and editing **executable BPMN 2.0** models targeting **Flowable Open Source 8.0.0**, built on [bpmn.io](https://bpmn.io) (`bpmn-js`, `diagram-js`, `bpmn-moddle`) and the pinned [`@jylups/*`](https://www.npmjs.com/org/jylups) Flowable integration packages.

## Repository layout

| Path | Description |
|------|-------------|
| `packages/editor` | npm library `flowable-bpmn-editor` (public API wrapper around `@jylups/flowable-bpmn-js`) |
| `packages/sample-extension` | Independent sample extension (custom `app:*` moddle, properties panel, palette, cleanup behavior) |
| `apps/demo` | Vite demo stand (EN/RU UI, samples, diagnostics, Standard ↔ Extended toggle) |
| `compat/flowable-8` | Gradle + JUnit 5 harness against Flowable **8.0.0** (`BpmnXMLConverter`, `ProcessValidator`, in-memory engine) |
| `compat/export` | Playwright + Vite harness that round-trips demo BPMN through `FlowableBpmnEditor` |
| `docs/` | Compatibility matrix and gap report |

## Requirements

- Node.js **20+** (24+ recommended; `@jylups/flowable-bpmn-js` declares Node ≥ 24)
- npm **10+**
- JDK **21+** (for `compat/flowable-8`)

## Install

```bash
git clone https://github.com/digitilius/flowable-bpmn-editor.git
cd flowable-bpmn-editor
npm install
```

Pinned Flowable/bpmn.io related versions are enforced via root `overrides` and exact versions in workspace packages. Commit includes `package-lock.json`.

## Demo stand (local, no server)

```bash
npm run dev
# or
npm run demo
```

Open the URL printed by Vite (default `http://127.0.0.1:5173`). The demo is fully offline: no account, database, or running Flowable engine.

Features:

- Toolbar: new process, open `.bpmn`/`.xml`, export BPMN XML / SVG, undo/redo, zoom, fit-to-view, dirty indicator
- **EN / RU** language switch (demo chrome + editor `locale`)
- **Standard** vs **Extended (sample extension)** mode (recreates the editor instance)
- Sample processes and diagnostics panel (click items with element ids to focus the canvas)

## Build

```bash
npm run build
```

## Typecheck

```bash
npm run typecheck
```

## Tests

Unit tests (**Vitest**, pure logic in each workspace):

```bash
npm test
```

Library integration tests (**Playwright** + Vite harness under `packages/editor/e2e`) run as part of `packages/editor` `npm test`.

Browser smoke test (**Playwright**, demo stand dev server):

```bash
npm run test:e2e
```

Flowable **8.0.0** compatibility (exports demo BPMN through the editor, then runs Java tests):

```bash
npm run test:compat
```

Details: [compat/flowable-8/README.md](compat/flowable-8/README.md) and [docs/flowable-8.0.0-compatibility.md](docs/flowable-8.0.0-compatibility.md).

## Using the library (sketch)

```ts
import { FlowableBpmnEditor } from 'flowable-bpmn-editor';
import '@jylups/flowable-bpmn-js/dist/assets/diagram-js.css';
// …other bpmn.io / Flowable CSS assets (see apps/demo/src/styles.css)

const editor = new FlowableBpmnEditor({
  container: document.getElementById('canvas')!,
  propertiesPanelContainer: document.getElementById('properties')!,
  locale: 'en',
});

await editor.createNewDiagram({ processId: 'myProcess', processName: 'My process' });
const xml = await editor.exportXML();
```

Optional sample extension:

```ts
import { createSampleExtension } from '@flowable-bpmn-editor/sample-extension';

const ext = createSampleExtension();
const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  additionalModules: ext.additionalModules,
  moddleExtensions: ext.moddleExtensions,
});
```

## License

Library license for publication is **to be agreed** before npm release. Third-party notices for bpmn.io, diagram-js, and `@jylups/*` remain in dependency trees; the bpmn.io logo must stay visible in embedded editors per bpmn-js license terms.

## Roadmap

- **Stage 3+:** Optional typed-task modules, stricter export gates, additional locales.