package org.backend.controller

import jakarta.persistence.EntityNotFoundException
import org.backend.repository.DockerContainer
import org.backend.services.DockerContainerService
import org.backend.utils.logger
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/dockercontainer")
class DockerContainerController(private val dockerContainerService: DockerContainerService) {

    private val logger = logger<DockerContainerController>()

    @PostMapping("/load")
    fun loadData(@RequestBody request: FilePathRequest): ResponseEntity<String> {
        return try {
            logger.info("Loading Data")
            dockerContainerService.loadCsvAndInsertData(request.filePath)
            ResponseEntity.ok("Data loaded successfully!")
        } catch (e: Exception) {
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("Error: ${e.message}")
        }
    }

    @GetMapping("/get/all")
    fun getAllDockerContainers(): ResponseEntity<List<DockerContainer>> {
        logger.info("Getting all docker containers")
        return ResponseEntity.ok(dockerContainerService.getAllDockerContainers())
    }

    @GetMapping("/getByName/{name}")
    fun getDockerContainerByName(@PathVariable name: String): ResponseEntity<DockerContainer> {
        logger.info("Getting docker container by name: $name")
        return try {
            ResponseEntity.ok(dockerContainerService.getByName(name))
        } catch (e: EntityNotFoundException) {
            logger.error("Docker container with name:$name not found")
            ResponseEntity.notFound().build()
        }
    }

    @PostMapping("/create")
    fun createDockerContainer(@RequestBody request: CreateDockerContainerRequest): ResponseEntity<DockerContainer> {
        logger.info("Creating docker container with name: ${request.containerName}")
        return try {
            ResponseEntity.ok(dockerContainerService.create(request.containerName))
        } catch (e: IllegalArgumentException) {
            logger.error("Docker container with name: ${request.containerName} already exists")
            ResponseEntity.badRequest().body(null)
        }
    }

    @PutMapping("/update/{oldName}")
    fun updateDockerContainer(@PathVariable oldName: String, @RequestBody request: UpdateDockerContainerRequest): ResponseEntity<DockerContainer> {
        logger.info("Updating docker container with name: $oldName to ${request.newName}")
        return try {
            ResponseEntity.ok(dockerContainerService.update(oldName, request.newName))
        } catch (e: EntityNotFoundException) {
            logger.error("Docker container with name: $oldName not found")
            ResponseEntity.notFound().build()
        } catch (e: IllegalArgumentException) {
            logger.error("Unknown error")
            ResponseEntity.badRequest().body(null)
        }
    }

    @DeleteMapping("/delete/{name}")
    fun deleteDockerContainer(@PathVariable name: String): ResponseEntity<Any> {
        logger.info("Deleting docker container with name: $name")
        return try {
            dockerContainerService.delete(name)
            ResponseEntity.noContent().build()
        } catch (e: EntityNotFoundException) {
            logger.error("Docker container with name: $name not found")
            ResponseEntity.notFound().build()
        } catch (e: Exception) {
            logger.error("Unknown error")
            ResponseEntity.badRequest().body(e.message)
        }
    }
}

data class CreateDockerContainerRequest(val containerName: String)
data class UpdateDockerContainerRequest(val newName: String)
