package org.backend.controller

import org.backend.services.DockerEngineService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/dockerengine")
class DockerEngineController(
    private val dockerEngineService: DockerEngineService
) {

    data class DockerEngineDTO(
        val id: Int = 0,
        val nodeName: String,
        val mode: String,
        val username: String,
        val password: String,
        val url: String,
        val tls: Boolean,
        val containerNames: List<String>
    )

    data class CreateDockerEngineRequest(
        val fqeId: Int,
        val nodeName: String,
        val connectionMode: String,
        val username: String,
        val password: String,
        val url: String,
        val tls: Boolean,
        val containerNames: List<String>
    )

    @GetMapping("/get/all")
    fun getAllDockerEngines(): ResponseEntity<List<DockerEngineDTO>> {
        val dockerEngines = dockerEngineService.getAllDockerEngines()
        return ResponseEntity.ok(dockerEngines)
    }

    @GetMapping("/get/{id}")
    fun getDockerEngineById(@PathVariable id: Int): ResponseEntity<DockerEngineDTO> {
        val dockerEngine = dockerEngineService.getDockerEngineById(id)
        return ResponseEntity.ok(dockerEngine)
    }

    @GetMapping("/get/fqe/{fqeId}")
    fun getDockerEnginesByFqeId(@PathVariable fqeId: Int): ResponseEntity<List<DockerEngineDTO>> {
        val dockerEngines = dockerEngineService.getDockerEnginesByFqeId(fqeId)
        return ResponseEntity.ok(dockerEngines)
    }

    @PostMapping
    fun create(@RequestBody request: CreateDockerEngineRequest): ResponseEntity<Void> {
        dockerEngineService.create(
            fqeId = request.fqeId,
            nodeName = request.nodeName,
            connectionMode = request.connectionMode,
            username = request.username,
            password = request.password,
            url = request.url,
            tls = request.tls,
            containerNames = request.containerNames
        )
        return ResponseEntity.status(HttpStatus.CREATED).build()
    }

    data class UpdateDockerEngineRequest(
        val nodeName: String,
        val mode: String,
        val username: String,
        val password: String,
        val url: String,
        val tls: Boolean,
        val containerNames: List<String>
    )

    @PutMapping("/update/{id}")
    fun update(@PathVariable id: Int, @RequestBody request: UpdateDockerEngineRequest): ResponseEntity<DockerEngineDTO> {
        val updated = dockerEngineService.update(
            id = id,
            nodeName = request.nodeName,
            connectionMode = request.mode,
            username = request.username,
            password = request.password,
            url = request.url,
            tls = request.tls,
            containerNames = request.containerNames
        )
        return ResponseEntity.ok(updated)
    }

    @DeleteMapping("/delete/{id}")
    fun delete(@PathVariable id: Int): ResponseEntity<Void> {
        dockerEngineService.delete(id)
        return ResponseEntity.noContent().build()
    }

    @PostMapping("/sync-relationships")
    fun syncFqeDockerEngineRelationships(): ResponseEntity<String> {
        dockerEngineService.syncFqeDockerEngineRelationships()
        return ResponseEntity.ok("FQE-DockerEngine relationships synchronized successfully")
    }
}
