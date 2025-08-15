pluginManagement {
    repositories {
        mavenCentral()
        gradlePluginPortal()
    }
}

rootProject.name = "FQEBench"
include(":bench-runner", ":spring-backend")
