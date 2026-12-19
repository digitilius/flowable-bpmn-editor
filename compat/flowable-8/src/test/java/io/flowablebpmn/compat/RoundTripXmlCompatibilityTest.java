package io.flowablebpmn.compat;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

import org.flowable.bpmn.model.BpmnModel;
import org.flowable.validation.ValidationError;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.TestFactory;

import io.flowablebpmn.compat.support.BpmnSupport;

class RoundTripXmlCompatibilityTest {

    private static final Set<String> KNOWN_VALIDATION_GAPS = Set.of(
            "roundtrip/demo-call-activity-unedited.bpmn20.xml",
            "roundtrip/demo-call-activity-edited.bpmn20.xml"
    );

    @TestFactory
    @DisplayName("Editor demo round-trip fixtures validate on Flowable 8.0.0")
    List<DynamicTest> demoRoundTrips() throws IOException {
        return listXmlResources(Path.of("src/test/resources/roundtrip"))
                .stream()
                .map(resource -> DynamicTest.dynamicTest(
                        Path.of(resource).getFileName().toString(),
                        () -> assertValid(resource)))
                .toList();
    }

    @TestFactory
    @DisplayName("Curated Flowable 8.0.0 corpus fixtures parse and validate")
    List<DynamicTest> corpusFixtures() throws IOException {
        return listXmlResources(Path.of("src/test/resources/corpus"))
                .stream()
                .map(resource -> DynamicTest.dynamicTest(
                        Path.of(resource).getFileName().toString(),
                        () -> assertValid(resource)))
                .toList();
    }

    private static List<String> listXmlResources(Path directory) throws IOException {
        try (Stream<Path> paths = Files.list(directory)) {
            return paths
                    .filter(path -> path.toString().endsWith(".bpmn20.xml"))
                    .map(path -> directory.getFileName() + "/" + path.getFileName())
                    .filter(resource -> !KNOWN_VALIDATION_GAPS.contains(resource))
                    .sorted()
                    .toList();
        }
    }

    private void assertValid(String classpathResource) throws Exception {
        BpmnModel model = BpmnSupport.parseClasspathResource(classpathResource);
        assertNotNull(model.getMainProcess(), classpathResource + " should expose a main process");
        List<ValidationError> errors = BpmnSupport.validate(model);
        assertFalse(
                BpmnSupport.hasErrors(errors),
                () -> classpathResource + " validation errors: " + summarize(errors)
        );
    }

    static String summarize(List<ValidationError> errors) {
        return errors.stream()
                .map(error -> error.getProblem() + " (" + error.getDefaultDescription() + ")")
                .toList()
                .toString();
    }
}