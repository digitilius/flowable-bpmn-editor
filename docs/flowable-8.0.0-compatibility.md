# Flowable Open Source 8.0.0 compatibility matrix (Stage 1B)

This document reports **observed** compatibility between:

- **Editor stack:** `flowable-bpmn-editor` + pinned `@jylups/*` (`flowable-bpmn-js@0.1.3`, `flowable-bpmn-moddle@0.1.1`, `bpmn-js-properties-panel-flowable@0.1.0`)
- **Engine baseline:** Flowable OSS **`8.0.0`** (`BpmnXMLConverter`, `BpmnModel`, `ProcessValidator`, in-memory `ProcessEngine`)

Verification harness: `compat/flowable-8` (see [compat/flowable-8/README.md](../compat/flowable-8/README.md)).

Legend for **Status:** `supported` | `partial` | `missing` | `n/a` (not applicable in OSS editor target).

Columns **Read / Write / Edit in panel** refer to the **editor + jylups properties panel**. **Engine 8.0.0 verified** means parse + `ProcessValidator` and/or deployment test in this repo.

---

## 1. Process / Start event

| Property / concern | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| Process `id`, `name` | yes | yes | General group | yes (round-trip + corpus) | supported |
| `isExecutable` | yes | yes | Process group | yes | supported |
| `flowable:initiator` on process | moddle | yes | Process / Start groups (jylups) | yes (when variable provided) | supported |
| `flowable:candidateStarterUsers/Groups` | moddle | yes | Process group | corpus validates | supported |
| `flowable:historyLevel` / include-in-history | moddle | yes | Process group | parse only; OSS history levels limited vs commercial | partial |
| Start event forms (`formKey`, `formProperties`) | yes | yes | Start event / Form groups | corpus + round-trip | supported |
| Start without start event (invalid) | n/a | n/a | client lint only | **Validator often does not error**; runtime start fails (`InvalidModelValidationTest`) | partial |

## 2. User Task

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `flowable:assignee` | yes | yes | Assignment group (or sample directory group) | yes (approval + extension deploy) | supported |
| `candidateUsers` / `candidateGroups` | yes | yes | Assignment | corpus `user-task-assignee-extension` | supported |
| `owner`, `dueDate`, `priority`, `category` | moddle | yes | User task groups | parse/validate in corpus MI test | supported |
| `formKey`, form properties | yes | yes | Task form / Form properties | parse in corpus | supported |
| `taskListeners` | yes | yes | Task listeners list | corpus MI + listeners | supported |
| `flowable:customResource` identity links | moddle | yes | Custom resources group | parse in moddle; limited engine tests | partial |

## 3. Service Task

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `flowable:class` | yes | yes | Implementation | corpus `service-class-parallel` | supported |
| `flowable:expression` | yes | yes | Implementation | yes (`demo-automated-edited` deploy) | supported |
| `flowable:delegateExpression` | yes | yes | Implementation | corpus + child in call-activity demo | supported |
| Field injection (`flowable:field`) | moddle | yes | Field injection group | parse in listener fixtures | supported |
| `flowable:resultVariableName` | moddle | yes | Implementation / expression entries | corpus expression test | supported |

## 4. External Worker

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `flowable:type="external"` + `flowable:topic` | yes | yes | External worker group | corpus + automated demo reaches external job | supported |
| In/out variable mappings for external worker | moddle | yes | External worker in/out groups | parse only in this harness | partial |

## 5. Async

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `flowable:async` / `exclusive` on activity | moddle | yes | Async group | corpus async fixtures | supported |
| `flowable:asyncLeave` / `asyncLeaveExclusive` | moddle | yes | Async group | corpus `async-leave-service` | supported |
| `flowable:failedJobRetryTimeCycle` | moddle | yes | Async / implementation | parse in moddle; not execution-tested here | partial |

## 6. Script Task

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `scriptFormat`, script body | yes | yes | Script task group | corpus `script-task-javascript` | supported |
| `flowable:resultVariable` | moddle | yes | Script task group | parse in corpus | supported |

## 7. Call Activity

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `calledElement` | yes | yes | Call activity group | corpus `call-activity-variables` | supported |
| In/out parameter mappings | moddle | yes | In/Out mappings groups | corpus validates | supported |
| `inheritVariables`, fallback/binding attrs | moddle | yes | Call activity group | parse; not all combinations execution-tested | partial |
| **Demo sample** (MI subprocess + call activity) | yes | yes | yes | **fails `ProcessValidator`** (`KnownCompatibilityGapsTest`) | partial |

## 8. Multi-instance

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `multiInstanceLoopCharacteristics` sequential/parallel | yes | yes | Multi-instance group | corpus MI test | supported |
| `flowable:collection` / `elementVariable` on activity | moddle | yes | Multi-instance group | corpus MI | supported |
| `completionCondition` | yes | yes | Multi-instance group | corpus | supported |
| Variable aggregations (jylups extension) | moddle | yes | Variable aggregations group | parse only | partial |
| MI on subprocess with collection on **subProcess** element (demo) | exported | yes | yes | **validation errors** | partial |

## 9. Events

| Combination | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| Timer catch / boundary | moddle | yes | Event definition groups | corpus event-based gateway | supported |
| Message catch | moddle | yes | Event registry / message groups | corpus event-based gateway | supported |
| Signal catch | moddle | yes | Event groups | corpus event-based gateway | supported |
| Error / escalation / terminate | moddle | yes | Event definition groups | parse in moddle; limited harness execution | partial |
| Event registry (send/receive, channel keys) | moddle | yes | Event registry groups | parse/validate; **runtime needs optional event-registry module** | partial |

## 10. Sequence Flow / Gateways

| Property | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| `conditionExpression` on sequence flow | yes | yes | Sequence flow group | corpus MI gateway | supported |
| Default flow on gateway | yes | yes | Gateway / sequence flow | parse in samples | supported |
| `flowable:skipExpression` | moddle | yes | Sequence flow group | parse; execution not fully covered | partial |
| Event-based gateway | yes | yes | n/a (model) | corpus validates | supported |

## 11. Listeners

| Type | Read | Write | Edit in panel | Engine 8.0.0 verified | Status |
| --- | --- | --- | --- | --- | --- |
| Execution listeners | yes | yes | Execution listeners | corpus `execution-listeners-process` | supported |
| Task listeners | yes | yes | Task listeners | corpus MI test | supported |
| Event registry listeners / channel listeners | moddle | yes | Event listener groups | parse only | partial |

## 12. Specialized service tasks (typed)

| Task type (jylups typed palette) | Round-trip XML preserve | Edit in panel | Engine 8.0.0 without extra modules | Status |
| --- | --- | --- | --- | --- |
| Mail, HTTP, Shell, Camel | moddle + draw module | Type-specific groups | **Requires appropriate engine modules/config** | partial |
| DMN / Case | moddle | yes | **Requires DMN/CMMN engines** | partial |
| Send Event / Event Registry task types | moddle | yes | **Requires event registry** | partial |
| External worker (see §4) | yes | yes | yes (job API) | supported |
| App sample notification (`app:applicationTaskKind`) | yes (app namespace) | palette sample | class delegate must exist at runtime | partial |

---

## Third-party / unknown namespaces

| Concern | Observation | Status |
| --- | --- | --- |
| `app:*` sample extension attributes | Survive editor import/export; present in XML after round-trip (`ExtensionAndDiPreservationTest`) | supported (XML) |
| `app:*` in `BpmnModel` | Ignored by Flowable engine (no failure on parse/validate/deploy) | n/a engine |
| BPMN DI (`bpmndi:*`) | Preserved across editor round-trip; engine ignores DI for execution | supported |

---

## Discrepancies & Stage 2 recommendations

| ID | Input / model | Flowable 8.0.0 expected | Actual in harness | Recommended fix |
| --- | --- | --- | --- | --- |
| GAP-01 | `demo-call-activity-*.bpmn20.xml` — MI attributes on `subProcess` + nested call activity | Valid MI + call activity deployable | `ProcessValidator` errors after editor round-trip | Align demo BPMN with Flowable MI shape (`multiInstanceLoopCharacteristics` holds collection); add editor lint rule |
| GAP-02 | `invalid/executable-without-start.bpmn20.xml` | Clear designer-time error | `ProcessValidator` passes; `startProcessInstanceByKey` throws | Strengthen client lint (already partial); document; optionally add export-time gate |
| GAP-03 | Demo service tasks with `flowable:class="com.example.*"` | Runtime delegate on classpath | `FlowableException` on execution | Use expressions in tutorials or document placeholder classes; sample-extension service task is intentional |
| GAP-04 | jylups moddle vs OSS 8.0.0 | Only OSS-supported attributes | Some moddle fields (event registry, advanced history) are **forward-compatible** with upstream Flowable main | Matrix marks `partial`; add export profile “OSS 8.0.0 strict” in Stage 2 |
| GAP-05 | Activiti namespace in upstream corpus | Flowable accepts migrated XML | jylups migrates Activiti → Flowable on import (`FlowableXMLModule`) | Document; keep regression tests on migrated exports |
| GAP-06 | Typed tasks (DMN, CMMN, HTTP, Mail) | Executable only with modules | XML validates; runtime needs optional modules | Document in matrix; panel may edit fields that are deploy-only with extensions |

### Snippet: GAP-01 (demo call activity)

```xml
<subProcess id="miSub" flowable:collection="${items}" flowable:elementVariable="item">
  <multiInstanceLoopCharacteristics isSequential="false"/>
  ...
</subProcess>
```

After round-trip this still fails Flowable 8.0.0 validation in `KnownCompatibilityGapsTest` — treat as a **known demo defect**, not an engine regression.

---

## Test evidence (this repo)

| Suite | What it proves |
| --- | --- |
| `npm run compat:export` | Demo samples + controlled `commandStack` edits exported via `FlowableBpmnEditor` |
| `RoundTripXmlCompatibilityTest` | Parse + `ProcessValidator` for round-trip + corpus (except documented gaps) |
| `KnownCompatibilityGapsTest` | Documents call-activity demo validator failure |
| `InvalidModelValidationTest` | Broken sequence flow rejected; missing start blocks runtime |
| `ProcessDeploymentExecutionTest` | Approval, expression service task, external worker job, extension deploy |
| `ExtensionAndDiPreservationTest` | `app:*` + DI preserved in XML |

Engine dependencies (pinned): `org.flowable:flowable-engine:8.0.0`, `flowable-bpmn-converter:8.0.0`, `flowable-process-validation:8.0.0`.