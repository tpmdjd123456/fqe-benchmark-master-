package org.backend.services

import com.opencsv.CSVReader
import jakarta.persistence.EntityNotFoundException
import org.springframework.stereotype.Service
import org.backend.repository.*
import org.backend.repository.BenchmarkRepository
import org.backend.repository.Benchmark
import org.springframework.transaction.annotation.Transactional
import org.springframework.data.domain.PageRequest
import java.io.File
import java.io.FileNotFoundException
import java.io.FileReader
import java.time.LocalDateTime

@Service
class ResultService(
    private val resultRepository: ResultRepository,
    private val availableFqeRepository: AvailableFQERepository,
    private val benchmarkRepository: BenchmarkRepository,
    private val queryService: QueryService,
) {

    data class ResultsDTO(
        val id: Int,
        val benchmark_id: Int,
        val query_id: Int,
        val availableFqeName: String,
        val queryPlan_id: Int?,
        val failed: Boolean,
        val execution_time: Long,
        val sent_data: Long,
        val received_data: Long,
        val avg_cpu: Long,
        val avg_mem: Long,
        val createdAt: LocalDateTime
    )

    private fun convertToDTO(result: Result): ResultsDTO {
        return ResultsDTO(
            id = result.id,
            benchmark_id = result.benchmark?.id ?: 0,
            query_id = result.query_id?.id ?: 0,
            availableFqeName = result.availableFQE?.name ?: "",
            queryPlan_id = result.queryPlan?.id,
            failed = result.failed,
            execution_time = result.execution_time,
            sent_data = result.sent_data,
            received_data = result.received_data,
            avg_cpu = result.avg_cpu,
            avg_mem = result.avg_mem,
            createdAt = result.created_at
        )
    }
    fun countResults(): Long = resultRepository.count()

    fun rankFQEsByExecutionTime(): List<Map<String, Any>> {
        val results = resultRepository.findAll()
        return results.groupBy { it.availableFQE?.name ?: "" }
            .map { (fqe, executions) -> mapOf("fqeName" to fqe, "avg_exec" to executions.map { it.execution_time }.average()) }
            .sortedBy { it["avg_exec"] as Double }
    }

    fun rankFQEsByResourceUsage(): List<Map<String, Any>> {
        val results = resultRepository.findAll()
        return results.groupBy { it.availableFQE?.name ?: "" }
            .map { (fqe, resource) -> mapOf("fqeName" to fqe, "avg_resource" to (resource.map { it.avg_cpu }.average() + resource.map { it.avg_mem }.average())) }
            .sortedBy { it["avg_resource"] as Double }
    }


    @Transactional
    fun getResultsById(id: Int): ResultsDTO {
        val result = resultRepository.findById(id).orElseThrow {
            IllegalArgumentException("Benchmark results with ID $id not found")
        }
        return convertToDTO(result)
    }


    @Transactional
    fun getResultsByBenchmarkId(benchmarkId: Int): List<ResultsDTO> {
        val results = resultRepository.findAllByBenchmarkId(benchmarkId)
        if (results.isEmpty()) {
            throw EntityNotFoundException("No results found for Benchmark with ID $benchmarkId")
        }
        return results.map { convertToDTO(it) }
    }


    @Transactional
    fun getParsedStatsByBenchmarkId(benchmarkId: Int): List<ParsedResultStatsDTO> {
        val parsedResults = resultRepository.findStatsByBenchmarkId(benchmarkId)
        return parsedResults
    }

    @Transactional
    fun getFailedResultsByBenchmarkId(benchmarkId: Int): List<FailedResultsDTO> {
        return resultRepository.getFailedResultsByBenchmarkId(benchmarkId)
    }


    @Transactional
    fun createResultsFromInput(
        benchmarkId: Benchmark,
        availableFqeName: String,
        resultInputs: List<org.benchmark.Result>
    ): List<Result> {

        val availableFQE = availableFqeRepository.findByName(availableFqeName)

        val results = resultInputs.map { input ->

            Result(
                benchmark = benchmarkId,
                query_id = queryService.getQueryById(input.queryID),
                availableFQE = availableFQE.orElseThrow(),
                failed = input.failed,
                execution_time = input.executionTime,
                sent_data = input.sentIO,
                received_data = input.recIO,
                avg_cpu = input.avgCPU,
                avg_mem = input.avgMem,
                created_at = LocalDateTime.now()
            )
        }

        return resultRepository.saveAll(results)
    }

    fun loadCsvAndInsertData(filePath: String) {
        val file = File(filePath)

        if (!file.exists()) {
            throw FileNotFoundException("File at $filePath not found!")
        }

        CSVReader(FileReader(file)).use { reader ->
            val list = mutableListOf<Result>()
            var benchmark: Benchmark? = null
            var benchmarkId: Int? = null
            val queryIds: MutableList<Query> = mutableListOf()
            val fqes: List<AvailableFQE> = availableFqeRepository.findAll()
            reader.forEachIndexed { index, line ->

                if (index == 0) return@forEachIndexed

                if (line.size == 10) {
                    val avg_cpu = line[0].toLong()
                    val avg_mem = line[1].toLong()
                    val execution_time = line[3].toLong()
                    val received_data = line[4].toLong()
                    val sent_data = line[5].toLong()
                    val available_fqe = line[6]
                    val benchmark_id = line[7].toInt()
                    val query_id = line[8].toInt()
                    val failed = line[9].toBoolean()

                    if (benchmarkId != benchmark_id){
                        benchmarkId = benchmark_id
                        benchmark = benchmarkRepository.findById(benchmark_id).get()
                    }
                    if (queryIds.all { it.id != query_id }) queryIds.add(queryService.getQueryById(query_id))

                    list.add(Result(
                        benchmark = benchmark,
                        query_id = queryIds.first { it.id == query_id },
                        availableFQE = fqes.first {it.name == available_fqe },
                        failed = failed,
                        execution_time = execution_time,
                        sent_data = sent_data,
                        received_data = received_data,
                        avg_cpu = avg_cpu,
                        avg_mem = avg_mem,
                    ))

                }
            }
            resultRepository.saveAll(list)
        }
    }

    // Dashboard-specific methods
    fun getRecentActivity(limit: Int): List<org.backend.controller.ActivityItem> {
        val recentResults = resultRepository.findRecentResults(PageRequest.of(0, limit))
        return recentResults.map { result ->
            org.backend.controller.ActivityItem(
                timestamp = result.created_at.format(java.time.format.DateTimeFormatter.ISO_LOCAL_DATE_TIME),
                type = "QUERY_EXECUTED",
                description = "Query '${result.query_id?.queryName ?: "Unknown"}' executed ${if (result.failed) "with failure" else "successfully"}",
                fqeName = result.availableFQE?.name,
                benchmarkId = result.benchmark?.id
            )
        }
    }

    fun getPerformanceStatistics(): org.backend.controller.PerformanceStats {
        val totalResults = resultRepository.count()
        val successfulResults = resultRepository.countByFailedFalse()
        val avgExecutionTime = if (totalResults > 0) {
            resultRepository.findAll().filter { !it.failed }.map { it.execution_time.toDouble() }.average()
        } else 0.0
        val totalExecutionTime = resultRepository.findAll().sumOf { it.execution_time }
        
        val successRate = if (totalResults > 0) successfulResults.toDouble() / totalResults else 0.0
        
        // Calculate queries per hour based on recent activity
        val oneHourAgo = LocalDateTime.now().minusHours(1)
        val recentQueries = resultRepository.findAll().count { it.created_at.isAfter(oneHourAgo) }
        
        return org.backend.controller.PerformanceStats(
            avgExecutionTimeMs = avgExecutionTime,
            totalExecutionTimeMs = totalExecutionTime,
            successRate = successRate,
            queriesPerHour = recentQueries.toDouble()
        )
    }

    fun getFqePerformanceComparison(): List<org.backend.controller.FqePerformanceComparison> {
        val allResults = resultRepository.findAll()
        return allResults.groupBy { it.availableFQE?.name ?: "Unknown" }.map { (fqeName, results) ->
            val avgTime = results.filter { !it.failed }.map { it.execution_time.toDouble() }.average()
            val successRate = results.count { !it.failed }.toDouble() / results.size
            org.backend.controller.FqePerformanceComparison(
                fqeName = fqeName,
                avgExecutionTime = if (avgTime.isNaN()) 0.0 else avgTime,
                totalQueries = results.size.toLong(),
                successRate = successRate
            )
        }
    }

    fun getExecutionTrends(startDate: LocalDateTime, endDate: LocalDateTime, fqeName: String?): List<org.backend.controller.ExecutionTrend> {
        val results = resultRepository.findAll().filter { result ->
            result.created_at.isAfter(startDate) && 
            result.created_at.isBefore(endDate) &&
            (fqeName == null || result.availableFQE?.name == fqeName)
        }
        
        return results.groupBy { it.created_at.toLocalDate() }.map { (date, dayResults) ->
            org.backend.controller.ExecutionTrend(
                date = date.toString(),
                totalExecutions = dayResults.size.toLong(),
                avgExecutionTime = dayResults.filter { !it.failed }.map { it.execution_time.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
                successCount = dayResults.count { !it.failed }.toLong(),
                failureCount = dayResults.count { it.failed }.toLong()
            )
        }.sortedBy { it.date }
    }

    fun getResourceUsageTrends(startDate: LocalDateTime, endDate: LocalDateTime, fqeName: String?): org.backend.controller.ResourceUsageStats {
        val results = resultRepository.findAll().filter { result ->
            result.created_at.isAfter(startDate) && 
            result.created_at.isBefore(endDate) &&
            (fqeName == null || result.availableFQE?.name == fqeName)
        }
        
        return org.backend.controller.ResourceUsageStats(
            avgCpuUsage = results.map { it.avg_cpu.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
            maxCpuUsage = results.maxOfOrNull { it.avg_cpu.toDouble() } ?: 0.0,
            avgMemoryUsage = results.map { it.avg_mem.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
            maxMemoryUsage = results.maxOfOrNull { it.avg_mem.toDouble() } ?: 0.0,
            avgIoSent = results.map { it.sent_data.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
            avgIoReceived = results.map { it.received_data.toDouble() }.average().let { if (it.isNaN()) 0.0 else it }
        )
    }

    fun getTopQueriesByPerformance(fqeName: String?, limit: Int): List<org.backend.controller.QueryPerformance> {
        val results = resultRepository.findAll().filter { result ->
            fqeName == null || result.availableFQE?.name == fqeName
        }
        
        return results.groupBy { it.query_id?.id ?: 0 }.values
            .map { queryResults ->
                val firstResult = queryResults.first()
                val avgTime = queryResults.filter { !it.failed }.map { it.execution_time.toDouble() }.average()
                val successRate = queryResults.count { !it.failed }.toDouble() / queryResults.size
                
                org.backend.controller.QueryPerformance(
                    queryId = firstResult.query_id?.id ?: 0,
                    queryName = firstResult.query_id?.queryName ?: "Unknown",
                    avgExecutionTime = if (avgTime.isNaN()) 0.0 else avgTime,
                    executionCount = queryResults.size.toLong(),
                    successRate = successRate,
                    fqeName = firstResult.availableFQE?.name ?: "Unknown"
                )
            }
            .sortedBy { it.avgExecutionTime }
            .take(limit)
    }

    fun getFailureRates(startDate: LocalDateTime, endDate: LocalDateTime, fqeName: String?): org.backend.controller.FailureRateStats {
        val results = resultRepository.findAll().filter { result ->
            result.created_at.isAfter(startDate) && 
            result.created_at.isBefore(endDate) &&
            (fqeName == null || result.availableFQE?.name == fqeName)
        }
        
        val overallRate = if (results.isNotEmpty()) results.count { it.failed }.toDouble() / results.size else 0.0
        
        val fqeRates = results.groupBy { it.availableFQE?.name ?: "Unknown" }.map { (name, fqeResults) ->
            org.backend.controller.FqeFailureRate(
                fqeName = name,
                failureRate = fqeResults.count { it.failed }.toDouble() / fqeResults.size,
                totalExecutions = fqeResults.size.toLong(),
                failures = fqeResults.count { it.failed }.toLong()
            )
        }
        
        return org.backend.controller.FailureRateStats(
            overallFailureRate = overallRate,
            failuresByFqe = fqeRates,
            commonFailureReasons = listOf() // Would need to parse error messages
        )
    }

    fun getFqeDetailedComparison(): List<org.backend.controller.FqeComparisonData> {
        val allResults = resultRepository.findAll()
        return allResults.groupBy { it.availableFQE?.name ?: "Unknown" }.map { (fqeName, results) ->
            val successfulResults = results.filter { !it.failed }
            org.backend.controller.FqeComparisonData(
                fqeName = fqeName,
                metrics = org.backend.controller.FqeMetrics(
                    avgExecutionTime = successfulResults.map { it.execution_time.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
                    totalQueries = results.size.toLong(),
                    successRate = successfulResults.size.toDouble() / results.size,
                    avgCpuUsage = results.map { it.avg_cpu.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
                    avgMemoryUsage = results.map { it.avg_mem.toDouble() }.average().let { if (it.isNaN()) 0.0 else it },
                    totalIoSent = results.sumOf { it.sent_data },
                    totalIoReceived = results.sumOf { it.received_data }
                )
            )
        }
    }

    fun getRecentBenchmarks(limit: Int): List<org.backend.controller.RecentBenchmark> {
        val recentResults = resultRepository.findAll()
            .sortedByDescending { it.created_at }
            .take(limit * 10) // Get more results to group by benchmark
        
        return recentResults.groupBy { it.benchmark?.id ?: 0 }.values
            .map { benchmarkResults ->
                val firstResult = benchmarkResults.first()
                val avgTime = benchmarkResults.filter { !it.failed }.map { it.execution_time.toDouble() }.average()
                
                org.backend.controller.RecentBenchmark(
                    benchmarkId = firstResult.benchmark?.id ?: 0,
                    benchmarkName = firstResult.benchmark?.name ?: "Unknown",
                    executedAt = benchmarkResults.maxOf { it.created_at }.format(java.time.format.DateTimeFormatter.ISO_LOCAL_DATE_TIME),
                    fqeName = firstResult.availableFQE?.name ?: "Unknown",
                    queryCount = benchmarkResults.distinctBy { it.query_id?.id }.size,
                    avgExecutionTime = if (avgTime.isNaN()) 0.0 else avgTime,
                    status = "COMPLETED"
                )
            }
            .sortedByDescending { it.executedAt }
            .take(limit)
    }

    fun getAverageExecutionTime(): Double {
        val results = resultRepository.findAll().filter { !it.failed }
        return if (results.isNotEmpty()) {
            results.map { it.execution_time.toDouble() }.average()
        } else 0.0
    }

    fun getOverallFailureRate(): Double {
        val totalResults = resultRepository.count()
        if (totalResults == 0L) return 0.0
        val failures = resultRepository.findAll().count { it.failed }
        return failures.toDouble() / totalResults
    }

    fun getActiveBenchmarksCount(): Long {
        // This would need to be implemented based on your benchmark tracking logic
        // For now, return 0 as we don't have active benchmark tracking in the current schema
        return 0L
    }

}
