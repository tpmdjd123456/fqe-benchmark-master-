package org.backend.controller

import org.backend.repository.Fqe
import org.backend.services.FqeService
import org.backend.services.FqeWithDockerEngineCount
import org.backend.services.AvailableFQEInfo
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/fqe")
class FqeController(
    private val fqeService: FqeService
) {

    @GetMapping("/count")
    fun countFQESetups(): ResponseEntity<Long> {
        return ResponseEntity.ok(fqeService.countFQESetups())
    }

    @GetMapping("/benchmark/{benchmarkId}")
    fun getAllByBenchmarkId(@PathVariable benchmarkId: Int): ResponseEntity<List<FqeWithDockerEngineCount>> {
        return ResponseEntity.ok(fqeService.getAllByBenchmarkId(benchmarkId))
    }

    @GetMapping("/{id}")
    fun getById(@PathVariable id: Int): ResponseEntity<Fqe> {
        return ResponseEntity.ok(fqeService.getById(id))
    }

    data class CreateFqeRequest(
        val benchmarkId: Int,
        val fqe: String,
        val username: String,
        val password: String,
        val url: String
    )

    data class FqeResponse(
        val id: Int,
        val availableFQE: AvailableFQEInfo,
        val username: String,
        val password: String,
        val url: String
    )

    @PostMapping
    fun createFqe(@RequestBody request: CreateFqeRequest): ResponseEntity<FqeResponse> {
        val created = fqeService.createFqe(
            request.benchmarkId,
            request.fqe,
            request.username,
            request.password,
            request.url
        )
        val response = FqeResponse(
            id = created.id,
            availableFQE = AvailableFQEInfo(created.availableFQE.name),
            username = created.username,
            password = created.password,
            url = created.url
        )
        return ResponseEntity.status(HttpStatus.CREATED).body(response)
    }

    data class UpdateFqeRequest(
        val username: String,
        val password: String,
        val url: String
    )

    @PutMapping("/{id}")
    fun updateFqe(@PathVariable id: Int, @RequestBody request: UpdateFqeRequest): ResponseEntity<Void> {
        fqeService.updateFqe(id, request.username, request.password, request.url)
        return ResponseEntity.noContent().build()
    }

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Int): ResponseEntity<Void> {
        fqeService.delete(id)
        return ResponseEntity.noContent().build()
    }

    @PostMapping("/sync-relationships")
    fun syncBenchmarkFqeRelationships(): ResponseEntity<String> {
        fqeService.syncBenchmarkFqeRelationships()
        return ResponseEntity.ok("Benchmark-FQE relationships synchronized successfully")
    }
}
