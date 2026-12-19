package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.flowable.bpmn.model.BpmnModel;
import org.flowable.validation.ValidationError;
import org.junit.jupiter.api.Test;

import io.flowablebpmn.compat.support.BpmnSupport;

/**
 * Documents models that round-trip through the editor but fail {@link org.flowable.validation.ProcessValidator} on OSS 8.0.0.
 */
class KnownCompatibilityGapsTest {

    @Test
    void demoCallActivitySampleFailsFlowable80ProcessValidation() throws Exception {
        for (String resource : List.of(
                "roundtrip/demo-call-activity-unedited.bpmn20.xml",
                "roundtrip/demo-call-activity-edited.bpmn20.xml")) {
            BpmnModel model = BpmnSupport.parseClasspathResource(resource);
            List<ValidationError> errors = BpmnSupport.validate(model);
            assertTrue(
                    BpmnSupport.hasErrors(errors),
                    () -> resource + " should fail validation until MI/call-activity demo is aligned: " + errors
            );
        }
    }
}