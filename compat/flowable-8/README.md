# Flowable Open Source 8.0.0 compatibility harness

Gradle module that validates BPMN XML (editor round-trips, curated engine corpus, and negative fixtures) using Flowable **8.0.0** `BpmnXMLConverter`, `ProcessValidator`, and an in-memory `ProcessEngine`.

## Prerequisites

- JDK **21+**
- Node.js **20+** (for generating editor round-trip fixtures)

## Commands

From the repository root:

```bash
npm run compat:export   # export demo samples through FlowableBpmnEditor → src/test/resources/roundtrip/
npm run test:compat     # export + ./gradlew test
```

From this directory:

```bash
./gradlew test
```

See [docs/flowable-8.0.0-compatibility.md](../../docs/flowable-8.0.0-compatibility.md) for the matrix and gap analysis.