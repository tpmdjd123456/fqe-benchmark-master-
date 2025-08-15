package org.backend.controller

import org.backend.services.BenchmarkService
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/benchmark")
class BenchmarkController (
    private val benchmarkService: BenchmarkService
) {
    //private val logger = logger<BenchmarkController>()

    @GetMapping("/get/all")
    fun getAllBenchmarks(): ResponseEntity<List<BenchmarkDTO>>{
        val benchmark = benchmarkService.getAllBenchmarks()
        return ResponseEntity.ok(benchmark)
    }

    @GetMapping("/get/{id}")
    fun getBenchmarkById(@PathVariable id: Int): ResponseEntity<BenchmarkDTO>{
        val benchmark = benchmarkService.getBenchmarkById(id)
        return ResponseEntity.ok(benchmark)
    }

    @PostMapping
    fun createBenchmark(@RequestBody benchmarkDTO: BenchmarkDTO): ResponseEntity<BenchmarkDTO>{
        val created = benchmarkService.createBenchmark(
            name = benchmarkDTO.name,
            description = benchmarkDTO.description,
            repetitions = benchmarkDTO.repetitions,
            query_interval = benchmarkDTO.query_interval
        )
        return ResponseEntity.ok(created)
    }

    @PutMapping("/update/{id}")
    fun updateBenchmark(@PathVariable id: Int, @RequestBody benchmarkDTO: BenchmarkDTO): ResponseEntity<BenchmarkDTO>{
        val updated = benchmarkService.updateBenchmark(
            id = id,
            name = benchmarkDTO.name,
            description = benchmarkDTO.description,
            repetitions = benchmarkDTO.repetitions,
            query_interval = benchmarkDTO.query_interval
        )
        return ResponseEntity.ok(updated)
    }

    @DeleteMapping("/delete/{id}")
    fun deleteBenchmark(@PathVariable id: Int): ResponseEntity<Void>{
        benchmarkService.deleteBenchmark(id)
        return ResponseEntity.noContent().build()
    }


    data class BenchmarkDTO(
        val id: Int = 0,
        var name: String,
        var description: String,
        var repetitions: Int,
        var query_interval: Int,
        var created_at: String? = null,
        var updated_at: String? = null
    )
}

data class FilePathRequest(val filePath: String)