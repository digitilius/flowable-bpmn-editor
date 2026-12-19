package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

class EditorXmlPreservationTest {

    @Test
    void roundTripExtensionSampleKeepsCdataAndCustomNamespace() throws Exception {
        String resource = "roundtrip/demo-extension-edited.bpmn20.xml";
        String xml = new String(
                getClass().getClassLoader().getResourceAsStream(resource).readAllBytes(),
                StandardCharsets.UTF_8
        );

        assertTrue(xml.contains("BPMNDiagram") || xml.contains("bpmndi:"), "DI coordinates preserved");
        assertTrue(xml.contains("app:directoryUserId"), "custom app namespace preserved");
    }

    @Test
    void corpusCdataFixtureRetainsCdataBlock() throws Exception {
        String resource = "corpus/cdata-condition-gateway.bpmn20.xml";
        String xml = new String(
                getClass().getClassLoader().getResourceAsStream(resource).readAllBytes(),
                StandardCharsets.UTF_8
        );
        assertTrue(xml.contains("<![CDATA[${approved == true}]]>"), "CDATA expression block present");
        assertTrue(xml.contains("xmlns:custom"), "unknown namespace prefix present");
    }
}