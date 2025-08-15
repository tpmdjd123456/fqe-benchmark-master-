package org.backend.services

import jakarta.persistence.EntityNotFoundException
import org.backend.repository.AvailableFQERepository
import org.backend.repository.BenchmarkRepository
import org.backend.repository.Fqe
import org.backend.repository.FqeRepository
import org.backend.repository.DockerEngineRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

data class AvailableFQEInfo(
    val name: String
)

data class FqeWithDockerEngineCount(
    val id: Int,
    val availableFQE: AvailableFQEInfo,
    val username: String,
    val password: String,
    val url: String,
    val dockerEngineCount: Int
)

@Service
class FqeService (
    private val fqeRepository: FqeRepository,
    private val availableFqeRepository: AvailableFQERepository,
    private val benchmarkRepository: BenchmarkRepository,
    private val dockerEngineRepository: DockerEngineRepository
){
    fun countFQESetups(): Long = fqeRepository.count()
    fun getAllByBenchmarkId(id: Int): List<FqeWithDockerEngineCount> {
        val fqes = fqeRepository.findAllByBenchmarkId(id)
        return fqes.map { fqe ->
            val dockerEngineCount = dockerEngineRepository.countByFqe_Id(fqe.id)
            FqeWithDockerEngineCount(
                id = fqe.id,
                availableFQE = AvailableFQEInfo(fqe.availableFQE.name),
                username = fqe.username,
                password = fqe.password,
                url = fqe.url,
                dockerEngineCount = dockerEngineCount.toInt()
            )
        }
    }

    fun getAllByBenchmark(id: Int): List<Fqe> = fqeRepository.findAllByBenchmarkId(id)

    fun getById(id: Int): Fqe = fqeRepository.findById(id).orElseThrow{EntityNotFoundException("FQE with ID $id not found. Please check the provided ID and try again.")}
    @Transactional
    fun getByIdFull(id: Int): Fqe {
        val fqe = fqeRepository.findById(id).orElseThrow{EntityNotFoundException("FQE with ID $id not found. Please check the provided ID and try again.")}
        fqe.dockerEngines.forEach { it.containerNames.size }
        return fqe
    }
    @Transactional
    fun createFqe(benchmarkId: Int, fqe: String, username: String, password: String, url: String): Fqe{
        val benchmark = benchmarkRepository.findById(benchmarkId)
            .orElseThrow { IllegalArgumentException("Benchmark with id $benchmarkId does not exist") }
        val availableFQE = availableFqeRepository.findByName(fqe)
            .orElseThrow { IllegalArgumentException("AvailableFQE with name $fqe does not exist") }
        val exists = fqeRepository
            .findAll()
            .any { it.benchmark?.id == benchmarkId && it.availableFQE.name == fqe }
        if (exists) {
            throw IllegalArgumentException("Benchmark already has FQE with name $fqe configured")
        }
        val newFqe = Fqe(
            benchmark = benchmark,
            availableFQE = availableFQE,
            username = username,
            password = password,
            url = url
        )
        return fqeRepository.save(newFqe)
    }
    @Transactional
    fun updateFqe(id: Int, username: String, password: String, url: String){
        val fqe = fqeRepository.findById(id).orElseThrow { EntityNotFoundException("Fqe with id: $id not found") }
        fqe.username = username
        fqe.password = password
        fqe.url = url
        fqeRepository.save(fqe)
    }
    @Transactional
    fun delete(id: Int){
        val fqe = fqeRepository.findById(id).orElseThrow { EntityNotFoundException("Fqe with id: $id not found")}
        fqeRepository.delete(fqe)
    }

    @Transactional
    fun syncBenchmarkFqeRelationships() {
        val allBenchmarks = benchmarkRepository.findAll()
        
        allBenchmarks.forEach { benchmark ->
            // Get all FQEs for this benchmark from the database
            val fqesForBenchmark = fqeRepository.findAllByBenchmarkId(benchmark.id)
            
            // Clear and repopulate the collection
            benchmark.fqes.clear()
            benchmark.fqes.addAll(fqesForBenchmark)
            
            benchmarkRepository.save(benchmark)
        }
    }

    fun countFqes(): Long = fqeRepository.count()
}