package org.backend.services

import jakarta.persistence.EntityNotFoundException
import org.backend.controller.BenchmarkController.BenchmarkDTO
import org.backend.repository.Benchmark
import org.backend.repository.BenchmarkRepository
import org.springframework.stereotype.Service
import java.time.LocalDateTime
import java.util.Optional

@Service
class BenchmarkService (
    private val benchmarkRepository: BenchmarkRepository
)
{
    fun countBenchmarks(): Long = benchmarkRepository.count()
    fun getAllBenchmarks(): List<BenchmarkDTO> = toDTOList(benchmarkRepository.findAll())
    fun findByName(name: String): Optional<BenchmarkDTO> = benchmarkRepository.findByName(name).map { toDTO(it) }
    fun getBenchmarkById(id: Int): BenchmarkDTO =
        toDTO(benchmarkRepository.findFullById(id).orElseThrow { EntityNotFoundException("Benchmark with ID $id not found") })
    fun getBenchmarkByIdStart(id: Int): Benchmark = benchmarkRepository.findFullById(id).orElseThrow { EntityNotFoundException("Benchmark with ID $id not found") }

    fun toDTO(benchmark: Benchmark): BenchmarkDTO = BenchmarkDTO(
        id = benchmark.id,
        name = benchmark.name,
        description = benchmark.description,
        repetitions = benchmark.repetitions,
        query_interval = benchmark.query_interval,
        created_at = benchmark.created_at.toString(),
        updated_at = benchmark.updated_at.toString()
    )

    fun toDTOList(benchmarkList: List<Benchmark>): List<BenchmarkDTO>{
        return benchmarkList.map { BenchmarkDTO(
            id = it.id,
            name = it.name,
            description = it.description,
            repetitions = it.repetitions,
            query_interval = it.query_interval,
            created_at = it.created_at.toString(),
            updated_at = it.updated_at.toString()
        ) }
    }

    fun createBenchmark(
        name: String,
        description: String,
        repetitions: Int,
        query_interval: Int
    ) : BenchmarkDTO
    {
        if (benchmarkRepository.findByName(name).isPresent) throw IllegalArgumentException("Benchmark with name '$name' already exists")
        val savedId = benchmarkRepository.save(
            Benchmark(
                name = name,
                description = description,
                repetitions = repetitions,
                query_interval = query_interval
            )
        ).id

        val loaded = benchmarkRepository.findFullById(savedId)
            .orElseThrow { IllegalStateException("Failed to reload saved benchmark") }

        return toDTO(loaded)
    }

    fun updateBenchmark(id: Int, name: String, description: String, repetitions: Int, query_interval: Int): BenchmarkDTO {
        val benchmark = benchmarkRepository.findById(id).orElseThrow{ EntityNotFoundException("Benchmark with ID $id not found") }
        benchmark.name = name
        benchmark.description = description
        benchmark.repetitions = repetitions
        benchmark.query_interval = query_interval
        benchmark.updated_at = LocalDateTime.now()
        return toDTO(benchmarkRepository.save(benchmark))
    }

    fun deleteBenchmark(id: Int){
        if (benchmarkRepository.findById(id).isEmpty) throw IllegalArgumentException("Benchmark with ID $id not found")
        benchmarkRepository.deleteBenchmarkById(id)
    }
}