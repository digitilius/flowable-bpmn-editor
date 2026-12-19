package io.flowablebpmn.compat.support;

import org.flowable.engine.ProcessEngine;
import org.flowable.engine.ProcessEngineConfiguration;

public final class FlowableEngineSupport {

    private FlowableEngineSupport() {}

    public static ProcessEngine createInMemoryEngine() {
        return ProcessEngineConfiguration.createStandaloneInMemProcessEngineConfiguration()
                .setDatabaseSchemaUpdate(ProcessEngineConfiguration.DB_SCHEMA_UPDATE_TRUE)
                .buildProcessEngine();
    }
}