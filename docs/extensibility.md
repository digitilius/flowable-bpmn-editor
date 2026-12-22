# Extensibility guide

This document describes how host applications customize **`@digitilius/flowable-bpmn-editor`** without forking the core library. All patterns below are implemented today in **`packages/sample-extension`** and wired from **`apps/demo`** (Extended mode) and the editor test harnesses.

## Architecture overview

The editor wraps `@jylups/flowable-bpmn-js` (`bpmn-js` Modeler + Flowable properties panel). Host-specific behavior is added through **composition**, not by editing `packages/editor`:

| Hook | Where it is set | What it does |
|------|-----------------|--------------|
| **`additionalModules`** | `FlowableBpmnEditorOptions` | Standard [didi](https://github.com/nikku/didi) / bpmn-js modules: properties panel providers, palette providers, event-bus behaviors, injected services. |
| **`moddleExtensions`** | `FlowableBpmnEditorOptions` | Custom BPMN moddle descriptors (extra XML attributes/types) registered with `bpmn-moddle`. |
| **`externalValidators`** | `FlowableBpmnEditorOptions` | Async (or sync) functions that return `Diagnostic` objects; merged with built-in client lint on every diagram change. Use this for **server-side rules** or app-specific checks. |
| **`translate` / `locale`** | `FlowableBpmnEditorOptions.locale` | Editor installs a `translate` service via `createTranslateModule`. Extensions call `translate('English key')`; hosts override strings with `locale: { locale: 'ru', translations: { ... } }`. |
| **`dataProviders`** | `FlowableBpmnEditorOptions` | Opaque key/value bag on the editor instance; retrieve with `editor.getDataProvider(key)`. The sample extension wires directory access through a factory you pass to `createSampleExtension`, typically closing over these providers. |
| **`linting`** | `FlowableBpmnEditorOptions` | Passed through to `bpmn-js-bpmnlint` inside jylups (optional diagram lint overlays via a `bpmnlint` config object). |

Core editor modules are always loaded first (locale, group-label helper, Flowable OSS 8.0.0 profile), then your `additionalModules`:

```ts
import { FlowableBpmnEditor } from '@digitilius/flowable-bpmn-editor';
import { createSampleExtension, mockDirectoryService } from '@flowable-bpmn-editor/sample-extension';

const ext = createSampleExtension({
  getDirectory: () => mockDirectoryService
});

const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  locale: 'en',
  additionalModules: ext.additionalModules,
  moddleExtensions: ext.moddleExtensions,
  dataProviders: { directory: mockDirectoryService }
});
```

Advanced callers can use `editor.get('modeling')`, `editor.get('eventBus')`, and other bpmn-js services the same way extension code does inside the modeler.

**Reference bundle:** `createSampleExtension()` returns `{ additionalModules, moddleExtensions }` — see `packages/sample-extension/src/index.ts`.

---

## Extending the properties panel

The Flowable panel is built with **`@bpmn-io/properties-panel`** and **`@jylups/bpmn-js-properties-panel-flowable`**. Customization uses **providers** registered on the injected `propertiesPanel` service.

### Adding a group, hiding another, and reordering

Study **`DirectoryAssignmentProvider.ts`**:

1. Implement a class with `getGroups(element)` returning a **function** `(groups) => modifiedGroups` (bpmn-js-properties-panel pattern).
2. Register with `propertiesPanel.registerProvider(priority, this)`.
3. Inside the returned function:
   - **Filter** groups you want to replace (sample removes `flowable-assignment`, id from jylups).
   - **Insert** your group (sample adds `app-directory-assignment` after the `general` group).
4. **Priority** controls order relative to other providers. In this repo:
   - Sample directory provider: **1500** (`DirectoryAssignmentProvider.ts`)
   - Built-in Flowable OSS 8.0 profile filter: **1600** (`flowableOss80Profile.ts`) — hides commercial/non-OSS group ids, does not remove your custom groups.
   - Lower numbers run earlier in the chain; each provider wraps the list returned by the previous one.

Stable Flowable group ids are exported as **`FLOWABLE_PROPERTY_GROUPS`** (for example `assignment: 'flowable-assignment'`). You can filter or reorder against those ids without hard-coding jylups internals in multiple places.

To **hide** a group without replacing it, return `groups.filter((g) => g.id !== 'some-id')`. The OSS profile module is an example: it removes groups listed in `FLOWABLE_OSS_80_HIDDEN_GROUP_IDS` and trims individual entries via `FLOWABLE_OSS_80_HIDDEN_ENTRY_IDS`. You can mount your own provider with a different priority or use `createFlowableOss80ProfileModule({ active: false })` if you need every jylups group visible.

### Custom entries and async directory/catalog UI

Panel entries are React/Preact components (see **`DirectoryUserSelect.tsx`**):

- Use **`useService('modeling')`**, **`useService('translate')`**, **`useService('eventBus')`**, and custom services registered in your `additionalModules` (sample: `sampleDirectoryService`).
- Build entries with helpers from `@bpmn-io/properties-panel` (`Group`, `SelectEntry`, `isSelectEntryEdited`, etc.).
- **`translate('Directory user')`** ensures labels go through the editor locale.

**Async catalog loading** (sample pattern):

1. Inject a service (`SampleDirectoryService`) that calls your API via a factory (`DirectoryServiceFactory` from host `dataProviders`).
2. In the entry component, `useEffect` loads options; track `loading` / `ready` / `error`.
3. Disable the control until `ready`; show translated placeholder labels while loading or on failure (`Loading directory…`, `Directory unavailable`).
4. Do **not** remove other groups — only replace the assignment group you intend to override; Flowable implementation, forms, listeners, etc. stay on the panel.

**Atomic property updates** (critical for undo): in `setValue`, call **`modeling.updateProperties(element, { ... })`** once with every attribute you need to change. The sample sets custom `directoryUserId` / `directoryUserLabel` **and** Flowable `assignee` in a single call so undo/redo restores all fields together and `commandStack.changed` fires once.

Listen to **`commandStack.changed`** (as in `DirectoryUserSelect`) if the entry must re-render when undo/redo changes the underlying business object.

---

## Custom palette tasks and element types

See **`AppPaletteProvider.ts`**:

1. Register `palette.registerProvider(priority, provider)` (sample uses priority **2000**).
2. Implement `getPaletteEntries()` returning palette action descriptors.
3. Create shapes with **`elementFactory.createShape({ type, ...attrs })`** then **`create.start(event, shape)`** from injected `create` service.
4. Use **`translate('Create App Notification Task')`** for titles.

The sample adds **`create.app-notification-task`**: a `bpmn:ServiceTask` with `applicationTaskKind="app-notification"` and a `class` delegate string. Optional **`hiddenPaletteEntries`** in module config demonstrates filtering palette keys without touching core.

Palette icons use standard bpmn-js CSS classes (e.g. `bpmn-icon-service-task`).

---

## Custom XML namespace (`moddleExtensions`)

### Defining descriptors

1. Add a moddle JSON descriptor (sample: **`packages/sample-extension/src/moddle/app.json`**).
   - Set `prefix` (e.g. `app`) and `uri` (sample uses `http://flowable-bpmn-editor.example/app`).
   - Extend BPMN types with new attributes (`directoryUserId` on `bpmn:UserTask`, `applicationTaskKind` on `bpmn:ServiceTask`).
2. Pass **`moddleExtensions: { app: appDescriptor }`** to `FlowableBpmnEditor` (prefix key must match descriptor `prefix`).

Exported XML uses your prefix (e.g. `app:directoryUserId="..."`). Import/export round-trips through the editor preserve these attributes when the extension is registered.

### Flowable 8.0.0 and unknown namespaces

Compatibility tests under **`compat/flowable-8`** deploy models that include the sample `app` namespace. Flowable **8.0.0** validates and executes processes while **ignoring extension attributes it does not map** to engine features — your custom attrs are safe for round-trip as long as they do not break BPMN semantics. Keep URIs stable across saves so diff/merge tools and your runtime can rely on them.

Import analysis in the editor may emit **info** diagnostics for unknown top-level XML namespaces; that does not block editing.

---

## Atomic undoable edits and cleanup on type replacement

### Prefer `modeling.updateProperties`

Never assign directly to `element.businessObject` in panel code. Use:

```ts
modeling.updateProperties(element, {
  directoryUserId: value || undefined,
  directoryUserLabel: label || undefined,
  assignee: value ? `\${${value}}` : undefined
});
```

Each call is one **command stack** entry → undo/redo, dirty state, and host toolbars stay consistent.

### Cleanup when the BPMN type changes

If users morph a user task into another shape, custom attributes may become meaningless. **`AppCleanupBehavior.ts`** listens to:

`commandStack.shape.replace.postExecuted`

When the new shape is **not** a `bpmn:UserTask`, it runs **`commandStack.execute('element.updateModdleProperties', { element, moddleElement, properties })`** to clear `directoryUserId`, `directoryUserLabel`, and `applicationTaskKind`. That keeps XML clean and remains undoable as part of the replace operation stack.

Register similar behaviors in your `additionalModules` bundle.

---

## Diagnostics, server validation, and translations

### Built-in client lint

On every `commandStack.changed`, the editor runs **`runClientLint`** (exported from the package) over the diagram: process/start/end checks, service task implementation, sequence flow ends, multi-instance placement, etc. Results use `source: 'client-lint'` and appear in **`editor.on('diagnostics', ...)`** and **`await editor.validate()`**.

There is **no** plug-in array inside `runClientLint` today. To add **custom client rules** you can:

1. **`externalValidators`** — return extra `Diagnostic[]` (sync or async); merged after client lint. Good for rules that need `editor.get('elementRegistry')` or a quick host API call.
2. **`runClientLint` + your own function** — call the exported helper from host UI and merge diagnostics you compute locally (same shape as `Diagnostic`).
3. **`linting.bpmnlint`** — optional **bpmnlint** rules and canvas overlays via jylups modeler config (separate from the diagnostics list).

### Server / host validator hook (`externalValidators`)

`ExternalValidator` receives `{ get: (name) => modeler.get(name) }` and returns `Diagnostic[]` or `Promise<Diagnostic[]>` with `source: 'external'`.

```ts
import type { ExternalValidator } from '@digitilius/flowable-bpmn-editor';

const serverRules: ExternalValidator = async ({ get }) => {
  const registry = get<{ getAll: () => { id: string }[] }>('elementRegistry');
  const xml = /* await your API using registry snapshot */;
  return xml.ok
    ? []
    : [{ severity: 'warning', source: 'external', message: xml.message, elementId: xml.taskId }];
};

const editor = new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  externalValidators: [serverRules]
});
```

Validators run during **`refreshDiagnostics()`** (after each diagram change). Use **`elementId`** when the host wants click-to-focus via **`editor.focusElement(id)`**.

### Translations (EN / RU and custom extension strings)

- Set **`locale: 'en' | 'ru'`** or **`locale: { locale: 'ru', translations: { 'My label': 'Моя метка' } }`**.
- Keys are the **English template strings** passed to `translate()` in your extension (e.g. `'Directory assignment'`, `'Create App Notification Task'`).
- Built-in Russian panel strings live in `packages/editor/src/locale/panel.ru.json`; sample extension keys such as **`Directory assignment`** are included there for demo/tests.
- For your own extension, pass overrides in `translations` or contribute keys to your host app’s locale files; merge with **`BUILT_IN_TRANSLATIONS`** if you build locale objects offline.
- Extensions that only ship English should still wrap user-visible strings in **`translate('...')`** so hosts can localize without forking your module.

Optional advanced use: import **`createTranslateModule`** when composing a custom module stack manually (the editor already mounts it before your `additionalModules`).

---

## Checklist for a new application extension

1. Moddle JSON + `moddleExtensions`.
2. One or more **`additionalModules`**: panel provider(s), optional palette provider, optional cleanup behavior.
3. Wire **`FlowableBpmnEditor`** with `additionalModules` and `moddleExtensions`.
4. Pass **`dataProviders`** / factories for REST, directory, or auth-aware services.
5. Use **`modeling.updateProperties`** for all property edits.
6. Add **`externalValidators`** for server rules; optional **`linting`** for bpmnlint overlays.
7. Supply **`locale.translations`** for non-English UI.
8. Run **`npm test`** in `packages/sample-extension`, **`npm run test:e2e`** on the demo, and **`npm run test:compat`** if you change XML shape semantics.

Further reading:

- [Flowable OSS 8.0.0 properties profile](flowable-oss-8.0.0-profile.md) — which Flowable groups are hidden by default.
- [Flowable 8.0.0 compatibility](flowable-8.0.0-compatibility.md) — engine validation scope.