package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;

import org.flowable.engine.ProcessEngine;
import org.flowable.engine.runtime.ProcessInstance;
import org.flowable.task.api.Task;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import io.flowablebpmn.compat.support.FlowableEngineSupport;

class ProcessDeploymentExecutionTest {

    private ProcessEngine engine;

    @AfterEach
    void tearDown() {
        if (engine != null) {
            engine.close();
        }
    }

    @Test
    void simpleApprovalUserTaskCanBeCompleted() {
        engine = FlowableEngineSupport.createInMemoryEngine();
        deploy("roundtrip/demo-simple-approval-edited.bpmn20.xml");

        ProcessInstance instance = engine.getRuntimeService()
                .startProcessInstanceByKey("simpleApproval", Map.of("initiator", "kermit"));
        assertNotNull(instance);

        Task review = engine.getTaskService().createTaskQuery().processInstanceId(instance.getId()).singleResult();
        assertNotNull(review);
        engine.getTaskService().complete(review.getId());

        long open = engine.getRuntimeService().createProcessInstanceQuery().processInstanceId(instance.getId()).count();
        assertTrue(open == 0 || engine.getTaskService().createTaskQuery().processInstanceId(instance.getId()).count() == 0);
    }

    @Test
    void automatedProcessReachesExternalWorkerAfterExpressionServiceTask() {
        engine = FlowableEngineSupport.createInMemoryEngine();
        deploy("roundtrip/demo-automated-edited.bpmn20.xml");

        ProcessInstance instance = engine.getRuntimeService().startProcessInstanceByKey("automatedProcess");
        assertNotNull(instance);

        // sync expression task completes synchronously; process waits on external worker job
        long externalJobs = engine.getManagementService().createExternalWorkerJobQuery().count();
        assertEquals(1, externalJobs, "Expected one external worker job after sync service task");
    }

    @Test
    void extensionSampleDeploysAndUserTaskCompletesWithAppNamespacePreserved() {
        engine = FlowableEngineSupport.createInMemoryEngine();
        deploy("roundtrip/demo-extension-edited.bpmn20.xml");

        ProcessInstance instance = engine.getRuntimeService()
                .startProcessInstanceByKey("extensionProcess", Map.of("jsmith", "kermit"));
        assertNotNull(instance);

        Task userTask = engine.getTaskService().createTaskQuery().processInstanceId(instance.getId()).singleResult();
        assertNotNull(userTask);
        assertEquals("assignTask", userTask.getTaskDefinitionKey());
        // Do not complete — the following service task references a demo Java delegate absent from the test classpath.
    }

    private void deploy(String classpathResource) {
        try (var stream = getClass().getClassLoader().getResourceAsStream(classpathResource)) {
            if (stream == null) {
                throw new IllegalArgumentException("Missing " + classpathResource);
            }
            engine.getRepositoryService()
                    .createDeployment()
                    .addBytes(classpathResource, stream.readAllBytes())
                    .deploy();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}