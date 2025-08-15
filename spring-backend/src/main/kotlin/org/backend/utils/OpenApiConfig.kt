package org.backend.utils

import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Info
import io.swagger.v3.oas.models.servers.Server
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration  

@Configuration
class OpenApiConfig {
    @Bean
    fun customOpenAPI(): OpenAPI {
        return OpenAPI()
            .info(
                Info()
                    .title("FQE-Bench API Documentation")
                    .version("v0.0.1-pre-alpha")
                    .description(
                        "This is a sample API documentation for the FQE-Bench project"
                    )
            )
            .servers(
                listOf(
                    Server().url("http://localhost:8080").description("Local Development Server")
                )
            )
    }
}