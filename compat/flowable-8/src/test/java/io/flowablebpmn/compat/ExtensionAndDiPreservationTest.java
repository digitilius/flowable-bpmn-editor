package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;

import org.flowable.bpmn.model.BpmnModel;
import org.junit.jupiter.api.Test;

import io.flowablebpmn.compat.support.BpmnSupport;

class ExtensionAndDiPreservationTest {

    @Test
    void editorRoundTripKeepsBpmnDiAndAppNamespaceOnExtensionSample() throws Exception {
        String resource = "roundtrip/demo-extension-edited.bpmn20.xml";
        String xml = new String(
                BpmnSupport.class.getClassLoader().getResourceAsStream(resource).readAllBytes(),
                StandardCharsets.UTF_8
        );

        assertTrue(xml.contains("BPMNDiagram") || xml.contains("bpmndi:"), "DI should be preserved in XML");
        assertTrue(xml.contains("app:directoryUserId"), "app:* assignee attributes should survive export");

        BpmnModel model = BpmnSupport.parseClasspathResource(resource);
        assertNotNull(model.getMainProcess());
        // Unknown namespace attributes are ignored by the engine model but must not break parse/validate.
    }
}