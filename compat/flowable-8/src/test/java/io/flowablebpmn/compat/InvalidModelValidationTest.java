package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;

import org.flowable.bpmn.model.BpmnModel;
import org.flowable.common.engine.api.FlowableException;
import org.flowable.validation.ValidationError;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import io.flowablebpmn.compat.support.BpmnSupport;
import io.flowablebpmn.compat.support.FlowableEngineSupport;

class InvalidModelValidationTest {

    private org.flowable.engine.ProcessEngine engine;

    @AfterEach
    void tearDown() {
        if (engine != null) {
            engine.close();
        }
    }

    @Test
    void brokenSequenceFlowReferenceIsRejectedByValidator() throws Exception {
        BpmnModel model = BpmnSupport.parseClasspathResource("invalid/missing-target-ref.bpmn20.xml");
        List<ValidationError> errors = BpmnSupport.validate(model);
        assertTrue(BpmnSupport.hasErrors(errors), "Expected validator errors for invalid sequence flow target");
    }

    @Test
    void executableProcessWithoutStartEventCannotBeStarted() throws Exception {
        // Flowable 8.0.0 ProcessValidator does not always flag missing start events on parse;
        // runtime startup is the reliable guard (documented in the compatibility matrix).
        engine = FlowableEngineSupport.createInMemoryEngine();
        deploy("invalid/executable-without-start.bpmn20.xml");
        assertThrows(
                FlowableException.class,
                () -> engine.getRuntimeService().startProcessInstanceByKey("invalidNoStart")
        );
    }

    private void deploy(String classpathResource) throws Exception {
        try (var stream = getClass().getClassLoader().getResourceAsStream(classpathResource)) {
            engine.getRepositoryService()
                    .createDeployment()
                    .addInputStream(classpathResource, stream)
                    .deploy();
        }
    }
}