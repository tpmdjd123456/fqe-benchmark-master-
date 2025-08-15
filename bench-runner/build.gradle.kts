import com.github.jengelman.gradle.plugins.shadow.tasks.ShadowJar

plugins {
    kotlin("jvm") version "2.1.20"
    id("com.github.johnrengelman.shadow") version "8.1.1"
    id("org.jetbrains.kotlin.plugin.serialization") version "2.1.20"
}


repositories {
    mavenCentral()
}


configurations.all{
    resolutionStrategy {
        force("io.netty:netty-buffer:4.1.96.Final") // conflict between arrow flight and drill (fixes drill)
    }
}


dependencies {
    implementation("org.apache.hive:hive-jdbc:4.0.1:standalone")
    implementation("io.trino:trino-jdbc:469")
    implementation("io.prestosql:presto-jdbc:350")
    implementation("com.github.docker-java:docker-java:3.4.1")
    implementation("com.github.docker-java:docker-java-core:3.4.1")
    implementation("com.github.docker-java:docker-java-api:3.4.1")
    implementation("com.github.docker-java:docker-java-transport-httpclient5:3.4.1")
    implementation("com.github.docker-java:docker-java-transport-okhttp:3.4.1")
    implementation("org.apache.httpcomponents.core5:httpcore5-h2:5.2.4")
    implementation("org.javassist:javassist:3.30.2-GA")
    implementation("org.apache.arrow:flight-sql-jdbc-driver:15.0.0"){exclude(group = "org.slf4j")}    // for Dremio
    //implementation("ch.qos.logback:logback-classic:1.5.11")
    //implementation("ch.qos.logback:logback-core:1.5.11")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.10.2")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")
    implementation(kotlin("reflect"))

    testImplementation(kotlin("test"))
}

tasks.test {
    useJUnitPlatform()
}

kotlin {
    jvmToolchain(17)
}

tasks {
    named<ShadowJar>("shadowJar") {
        isZip64 = true
        archiveBaseName.set("bench-runner")
        archiveClassifier.set("")
        archiveVersion.set("")
        mergeServiceFiles()
        manifest {
            attributes(mapOf("Main-Class" to ""))
        }
        exclude("META-INF/services/org.slf4j.spi.SLF4JServiceProvider")
        exclude("**/ch/qos/logback/**")
        exclude("**/org/slf4j/**")
        exclude("**/org/apache/logging/log4j/**")
    }
}
