import io.spring.gradle.dependencymanagement.dsl.DependencyManagementExtension

plugins {
	kotlin("jvm") version "2.1.20"
	kotlin("plugin.spring") version "2.1.20"
	kotlin("plugin.jpa") version "2.1.20"
	id("org.jetbrains.kotlin.plugin.serialization") version "2.1.20"
	id("org.springframework.boot") version "3.3.10"
	id("io.spring.dependency-management") version "1.1.6"
	id("org.asciidoctor.jvm.convert") version "3.3.2"
}

group = "org"
version = "0.0.1-SNAPSHOT"

apply(plugin = "io.spring.dependency-management")

the<DependencyManagementExtension>().apply {
	imports {
		mavenBom(org.springframework.boot.gradle.plugin.SpringBootPlugin.BOM_COORDINATES)
	}
}

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(17)
	}
}

kotlin {
	compilerOptions {
		freeCompilerArgs.addAll("-Xjsr305=strict")
	}
}


repositories {
	mavenCentral()
}

extra["snippetsDir"] = file("build/generated-snippets")

dependencies {
	implementation(project(":bench-runner")) {
	}
	implementation("jakarta.xml.bind:jakarta.xml.bind-api:4.0.2")
	implementation("com.fasterxml.woodstox:woodstox-core:7.1.1")
	implementation("org.glassfish.jaxb:jaxb-runtime:4.0.5")
	implementation("com.fasterxml.jackson.module:jackson-module-kotlin")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-web")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("com.google.code.gson:gson:2.8.9")		//ToDo replace with kotlinx.serialization
	implementation("org.jetbrains.kotlin:kotlin-reflect")
	implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core")
	implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")
	implementation("org.springframework.session:spring-session-core")
	implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:2.6.0")	//causes hibernate validator exception. Needs update, fixed with implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("io.jsonwebtoken:jjwt-api:0.12.6")
	implementation("io.jsonwebtoken:jjwt-impl:0.12.6")
	implementation("io.jsonwebtoken:jjwt-jackson:0.12.6")
	implementation("io.projectreactor:reactor-core:3.7.0")
	developmentOnly("org.springframework.boot:spring-boot-devtools")
	runtimeOnly("com.h2database:h2")
	testImplementation("org.springframework.boot:spring-boot-starter-test")
	testImplementation("org.jetbrains.kotlin:kotlin-test-junit5")
	testImplementation("org.springframework.restdocs:spring-restdocs-mockmvc")
	testImplementation("org.springframework.security:spring-security-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
	implementation("com.opencsv:opencsv:5.7.1")
	implementation("javax.xml.bind:jaxb-api:2.3.1")

}

tasks.withType<Test> {
	useJUnitPlatform()
}

tasks.withType<org.springframework.boot.gradle.tasks.run.BootRun> {
	jvmArgs = listOf(
		"-XX:ReservedCodeCacheSize=128m",
		"-XX:InitialCodeCacheSize=64m", 
		"-XX:+UseCompressedOops",
		"-Xms512m",
		"-Xmx2g"
	)
}

tasks.test {
	outputs.dir(project.extra["snippetsDir"]!!)
}

tasks.asciidoctor {
	inputs.dir(project.extra["snippetsDir"]!!)
	dependsOn(tasks.test)
}



//tasks.named<org.springframework.boot.gradle.tasks.run.BootRun>("bootRun") {
//	workingDir = file("..")
//}

//tasks.withType<JavaExec> {
//	jvmArgs(
//		"--add-opens=java.base/java.nio=org.apache.arrow.memory.core,ALL-UNNAMED",
//		"--add-exports", "java.base/sun.nio.ch=ALL-UNNAMED"
//	)
//}