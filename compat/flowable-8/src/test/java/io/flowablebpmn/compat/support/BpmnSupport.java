package io.flowablebpmn.compat.support;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamReader;

import org.flowable.bpmn.converter.BpmnXMLConverter;
import org.flowable.bpmn.model.BpmnModel;
import org.flowable.validation.ProcessValidator;
import org.flowable.validation.ValidationError;
import org.flowable.validation.ProcessValidatorFactory;

public final class BpmnSupport {

    private static final BpmnXMLConverter CONVERTER = new BpmnXMLConverter();
    private static final ProcessValidator VALIDATOR =
            new ProcessValidatorFactory().createDefaultProcessValidator();

    private BpmnSupport() {}

    public static BpmnModel parseClasspathResource(String classpathResource) throws Exception {
        try (InputStream inputStream = BpmnSupport.class.getClassLoader().getResourceAsStream(classpathResource)) {
            if (inputStream == null) {
                throw new IllegalArgumentException("Missing classpath resource: " + classpathResource);
            }
            XMLInputFactory factory = XMLInputFactory.newInstance();
            factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
            factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
            XMLStreamReader reader = factory.createXMLStreamReader(inputStream, StandardCharsets.UTF_8.name());
            return CONVERTER.convertToBpmnModel(reader);
        }
    }

    public static List<ValidationError> validate(BpmnModel model) {
        return VALIDATOR.validate(model);
    }

    public static boolean hasErrors(List<ValidationError> errors) {
        return errors.stream().anyMatch(error -> error.isWarning() == false);
    }
}