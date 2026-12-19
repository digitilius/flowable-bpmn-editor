package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.List;

import org.flowable.bpmn.model.BpmnModel;
import org.flowable.validation.ValidationError;
import org.junit.jupiter.api.Test;

import io.flowablebpmn.compat.support.BpmnSupport;

/**
 * Regression tests for historical compatibility gaps closed in Stage 2.
 */
class KnownCompatibilityGapsTest {

    @Test
    void demoCallActivityRoundTripPassesProcessValidation() throws Exception {
        for (String resource : List.of(
                "roundtrip/demo-call-activity-unedited.bpmn20.xml",
                "roundtrip/demo-call-activity-edited.bpmn20.xml")) {
            BpmnModel model = BpmnSupport.parseClasspathResource(resource);
            List<ValidationError> errors = BpmnSupport.validate(model);
            assertFalse(
                    BpmnSupport.hasErrors(errors),
                    () -> resource + " should validate after Stage 2 MI fix: " + errors
            );
        }
    }
}