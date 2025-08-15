package org.backend.utils

import org.slf4j.LoggerFactory
import org.springframework.boot.context.event.ApplicationReadyEvent
import org.springframework.context.event.EventListener
import org.springframework.core.env.Environment
import org.springframework.stereotype.Component
import org.springframework.web.client.RestTemplate
import java.io.File

@Component
class OpenApiGenerator(
    private val environment: Environment
) {
    companion object {
        private val logger = LoggerFactory.getLogger(OpenApiGenerator::class.java)
    }

    @EventListener(ApplicationReadyEvent::class)
    fun generateOpenApiFile() {

        try {
            //Thread.sleep(2000)

            val restTemplate = RestTemplate()
            val port = environment.getProperty("server.port", "8080")
            val contextPath = environment.getProperty("server.servlet.context-path", "")
            val baseUrl = "http://localhost:$port$contextPath"


            val openApiJson = restTemplate.getForObject(
                "$baseUrl/v3/api-docs",
                String::class.java
            )

            val outputFile = File("openapi.json")
            outputFile.writeText(openApiJson!!)


        } catch (e: Exception) {
            logger.error(e.message, e)
        }
    }
}