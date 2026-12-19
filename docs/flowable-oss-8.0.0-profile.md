# Flowable OSS 8.0.0 properties panel profile

`FlowableBpmnEditor` enables the **Flowable OSS 8.0.0 profile** by default (`flowableOss80Profile: true`). It uses a standard high-priority `propertiesPanel` provider filter — no fork of `@jylups/*`.

## Hidden groups

The following jylups property groups are **not shown** in OSS profile mode because they target optional Flowable modules or commercial-only integrations:

| Group id | Reason |
| --- | --- |
| `flowable-eventRegistry` | Event registry runtime |
| `flowable-eventOut` | Event registry out parameters |
| `flowable-eventCorrelation` | Event registry correlation |
| `flowable-eventListeners` | Channel / registry listeners |
| `flowable-sendEvent` | Send to event registry |
| `flowable-eventIn` / `flowable-eventOut` (service task) | Registry I/O on typed tasks |
| `flowable-triggerCorrelation` | Registry trigger correlation |
| `flowable-case` | CMMN / case engine |
| `flowable-variableAggregations` | Advanced MI aggregations (not in OSS harness) |
| `flowable-httpHandlers` | HTTP connector handlers (needs optional module) |
| `flowable-mapExceptions` | Camel exception mapping (needs optional module) |

XML import/export still preserves related attributes if present in the model; only the panel is filtered.

## Hidden entries

| Entry id | Reason |
| --- | --- |
| `flowable-historyLevel` | Commercial / extended history levels beyond typical OSS deployments |
| `flowable-includeInHistory` | Per-element history override tied to extended history |
| `flowable-isEagerExecutionFetching` | Advanced engine fetch mode |

## Disabling the profile

```ts
new FlowableBpmnEditor({
  container,
  propertiesPanelContainer,
  flowableOss80Profile: false
});
```

Use this in hosts that target Flowable with event registry, CMMN, or commercial history extensions.