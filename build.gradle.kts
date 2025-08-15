plugins {
    kotlin("jvm") version "2.1.20" apply false
}

subprojects {
    repositories {
        mavenCentral()
    }
}

tasks.register("start-backend") {
    dependsOn(":spring-backend:bootRun")
}