package org.backend.controller

import jakarta.persistence.EntityNotFoundException
import org.backend.repository.Result
import org.backend.repository.ResultRepository
import org.backend.services.ResultService
import org.backend.utils.logger
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import kotlin.math.pow

@RestController
@RequestMapping("/result")
class ResultController(
    private val resultRepository: ResultRepository,
    private val resultService: ResultService
) {
    private val logger = logger<ResultController>()


    //ToDo: This is from the old API, can be removed
    @GetMapping("/get/all/{benchmarkId}")
    fun getAllResults(@PathVariable benchmarkId: Int): ResponseEntity<List<Result>> {
        return ResponseEntity.ok(resultRepository.findAllByBenchmarkId(benchmarkId))
    }

    //ToDo: This Endpoint serves no purpose
    @GetMapping("/get/{id}")
    fun getResultsById(@PathVariable id: Int): ResponseEntity<ResultService.ResultsDTO> {
        logger.info("Getting Benchmark Results by ID: $id")
        return try {
            ResponseEntity.ok(resultService.getResultsById(id))
        } catch (e: Exception) {
            logger.error(e.message)
            ResponseEntity.notFound().build()
        }
    }

    @GetMapping("/getByBenchmark/{benchmarkId}")
    fun getResultsByBenchmarkId(@PathVariable benchmarkId: Int): ResponseEntity<List<ResultService.ResultsDTO>> {
        logger.info("Getting Benchmark Results by BenchmarkId: $benchmarkId")
        return try{
            val results = resultService.getResultsByBenchmarkId(benchmarkId)
            ResponseEntity.ok(results)
        }catch (e: EntityNotFoundException){
            logger.error(e.message)
            ResponseEntity.notFound().build()
        }
    }

    @GetMapping("/getByBenchmarkParsed/{benchmarkId}")
    fun getResultsParsed(@PathVariable benchmarkId: Int): ResponseEntity<Any> {
        logger.info("Getting parsed Benchmark Results by ID: $benchmarkId")
        return try {
            val results = resultService.getParsedStatsByBenchmarkId(benchmarkId)
            val failed = resultService.getFailedResultsByBenchmarkId(benchmarkId)

            // If no results, return empty data structures with 200 status
            if (results.isEmpty()) {
                logger.info("No results found for benchmark ID: $benchmarkId")
                val emptyMap = HashMap<String, Any>()
                emptyMap["results"] = emptyList<Any>()
                emptyMap["ranking"] = emptyList<Any>()
                emptyMap["failed"] = failed // Still return failed results even if no successful results
                emptyMap["units"] = HashMap<String, Any>().apply {
                    put("executionTime", "ms")
                    put("sentIo", "KB")
                    put("receivedIo", "KB")
                    put("memory", "MB")
                }
                return ResponseEntity.ok(emptyMap)
            }

            val optimalTimeUnit = results.maxOf { it.averageExecutionTime }.getOptimalTimeUnit()
            val optimalSentIoUnit = results.maxOf { it.averageSentData }.getOptimalBinaryPrefix()
            val optimalReceivedIoUnit = results.maxOf { it.averageReceivedData }.getOptimalBinaryPrefix()
            val optimalMemoryUnit = results.maxOf { it.averageAvgMem }.getOptimalBinaryPrefix()

            results.map { it.apply {
                averageExecutionTime = averageExecutionTime.toOptimalTimeUnit(optimalTimeUnit)
                averageSentData = averageSentData.toOptimalBinaryPrefix(optimalSentIoUnit)
                averageReceivedData = averageReceivedData.toOptimalBinaryPrefix(optimalReceivedIoUnit)
                averageAvgMem = averageAvgMem.toOptimalBinaryPrefix(optimalMemoryUnit)
            } }

            val ranking = results.groupBy { it.availableFQEName }
                .map { (fqeName, rowsForFqe) ->
                    val count = rowsForFqe.size.toDouble()
                    HashMap<String, Any>().apply {
                        put("availableFQEName", fqeName)
                        put("averageExecutionTimeRank", (rowsForFqe.sumOf { it.averageExecutionTime } / count))
                        put("averageSentIO", (rowsForFqe.sumOf { it.averageSentData } / count))
                        put("averageReceived", (rowsForFqe.sumOf { it.averageReceivedData } / count))
                        put("averageAvgCpu", rowsForFqe.sumOf { it.averageAvgCpu } / count)
                        put("averageAvgMem", rowsForFqe.sumOf { it.averageAvgMem } / count)
                    }
                }

            val map = HashMap<String, Any>()
            map["results"] = results
            map["ranking"] = ranking
            map["failed"] = failed
            map["units"] = HashMap<String, Any>().apply {
                put("executionTime", optimalTimeUnit)
                put("sentIo", optimalSentIoUnit)
                put("receivedIo", optimalReceivedIoUnit)
                put("memory", optimalMemoryUnit)
            }
            ResponseEntity.ok(map)
        } catch (e: EntityNotFoundException){
            logger.error(e.message)
            ResponseEntity.notFound().build()
        }
    }

}

fun Double.getOptimalBinaryPrefix(): String {
    if (this < 1024) return "B"
    val units = arrayOf("KiB", "MiB", "GiB", "TiB", "PiB", "EiB")
    var value = this
    var unitIndex = -1
    while (value >= 1024 && unitIndex < units.lastIndex) {
        value /= 1024
        unitIndex++
    }
    return units[unitIndex]
}

fun Double.toOptimalBinaryPrefix(binaryPrefix: String): Double {
    val prefix = arrayOf("B", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB").indexOfFirst { it == binaryPrefix }
    if (prefix == -1) return this
    return this / 1024.0.pow(prefix.toDouble())
}

fun Double.getOptimalTimeUnit(): String {
    if (this < 1000) return "ms"
    val units = arrayOf("s", "m", "h", "d")
    val factors = arrayOf(1000.0, 60.0, 60.0, 24.0)
    var value = this
    var unitIndex = -1
    while (unitIndex < units.lastIndex && value >= factors[unitIndex + 1]) {
        value /= factors[unitIndex + 1]
        unitIndex++
    }
    return units[unitIndex]
}

fun Double.toOptimalTimeUnit(timeUnit: String): Double {
    val units = arrayOf("ms", "s", "m", "h", "d")
    val factors = arrayOf(1.0, 1000.0, 60.0, 60.0, 24.0)
    val unitIndex = units.indexOfFirst { it == timeUnit }
    if (unitIndex == -1) return this
    var value = this
    for (i in unitIndex downTo 0) {
        value /= factors[i]
    }
    return value
}


