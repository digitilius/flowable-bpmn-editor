plugins {
    java
}

group = "com.flowablebpmn.editor"
version = "0.1.0"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

val flowableVersion = "8.0.0"

dependencies {
    implementation("org.flowable:flowable-engine:$flowableVersion")
    implementation("org.flowable:flowable-bpmn-converter:$flowableVersion")
    implementation("org.flowable:flowable-process-validation:$flowableVersion")

    testImplementation("org.junit.jupiter:junit-jupiter:5.11.4")
    testRuntimeOnly("com.h2database:h2:2.3.232")
}

tasks.test {
    useJUnitPlatform()
    testLogging {
        events("passed", "skipped", "failed")
        showStandardStreams = false
    }
    // Fail if round-trip fixtures were not generated (Stage 1B export step).
    doFirst {
        val roundtrip = file("src/test/resources/roundtrip")
        require(roundtrip.exists() && roundtrip.listFiles()?.isNotEmpty() == true) {
            "Missing roundtrip BPMN fixtures. Run `npm run compat:export` from the repository root first."
        }
    }
}