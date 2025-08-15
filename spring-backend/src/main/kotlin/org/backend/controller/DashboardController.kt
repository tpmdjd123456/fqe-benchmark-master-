package org.backend.controller

import org.backend.services.*
import org.backend.utils.logger
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

@RestController
@RequestMapping("/dashboard")
class DashboardController(
    private val benchmarkService: BenchmarkService,
    private val queryService: QueryService,
    private val resultService: ResultService,
    private val fqeService: FqeService,
    private val queryPlanService: QueryPlanService
) {
    private val logger = logger<DashboardController>()
    
    @GetMapping("/summary")
    fun getDashboardSummary(): ResponseEntity<DashboardSummary> {
        logger.info("Getting dashboard summary")
        
        val totalBenchmarks = benchmarkService.countBenchmarks()
        val totalQueries = queryService.countQueries()
        val totalResults = resultService.countResults()
        val totalFqes = fqeService.countFqes()
        
        val recentActivity = resultService.getRecentActivity(10)
        val performanceStats = resultService.getPerformanceStatistics()
        val fqeComparison = resultService.getFqePerformanceComparison()
        
        val summary = DashboardSummary(
            totalBenchmarks = totalBenchmarks,
            totalQueries = totalQueries,
            totalExecutions = totalResults,
            totalFqes = totalFqes,
            recentActivity = recentActivity,
            performanceStats = performanceStats,
            fqeComparison = fqeComparison
        )
        
        return ResponseEntity.ok(summary)
    }
    
    @GetMapping("/metrics")
    fun getDetailedMetrics(
        @RequestParam(defaultValue = "7") days: Int,
        @RequestParam(required = false) fqeName: String?
    ): ResponseEntity<DetailedMetrics> {
        logger.info("Getting detailed metrics for last $days days, FQE: $fqeName")
        
        val endDate = LocalDateTime.now()
        val startDate = endDate.minusDays(days.toLong())
        
        val executionTrends = resultService.getExecutionTrends(startDate, endDate, fqeName)
        val resourceUsage = resultService.getResourceUsageTrends(startDate, endDate, fqeName)
        val queryPerformance = resultService.getTopQueriesByPerformance(fqeName, 10)
        val failureRates = resultService.getFailureRates(startDate, endDate, fqeName)
        
        val metrics = DetailedMetrics(
            dateRange = DateRange(
                start = startDate.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME),
                end = endDate.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)
            ),
            executionTrends = executionTrends,
            resourceUsage = resourceUsage,
            topQueries = queryPerformance,
            failureRates = failureRates
        )
        
        return ResponseEntity.ok(metrics)
    }
    
    @GetMapping("/fqe-comparison")
    fun getFqeComparison(): ResponseEntity<List<FqeComparisonData>> {
        logger.info("Getting FQE comparison data")
        val comparison = resultService.getFqeDetailedComparison()
        return ResponseEntity.ok(comparison)
    }
    
    @GetMapping("/recent-benchmarks")
    fun getRecentBenchmarks(@RequestParam(defaultValue = "5") limit: Int): ResponseEntity<List<RecentBenchmark>> {
        logger.info("Getting recent benchmarks (limit: $limit)")
        val recentBenchmarks = resultService.getRecentBenchmarks(limit)
        return ResponseEntity.ok(recentBenchmarks)
    }
    
    @GetMapping("/system-health")
    fun getSystemHealth(): ResponseEntity<SystemHealth> {
        logger.info("Getting system health status")
        
        // Check various system components
        val avgExecutionTime = resultService.getAverageExecutionTime()
        val failureRate = resultService.getOverallFailureRate()
        val activeBenchmarks = resultService.getActiveBenchmarksCount()
        
        val health = SystemHealth(
            status = when {
                failureRate > 0.5 -> "CRITICAL"
                failureRate > 0.2 -> "WARNING"
                else -> "HEALTHY"
            },
            avgExecutionTimeMs = avgExecutionTime,
            failureRate = failureRate,
            activeBenchmarks = activeBenchmarks,
            lastUpdated = LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)
        )
        
        return ResponseEntity.ok(health)
    }
}

// Data Transfer Objects
data class DashboardSummary(
    val totalBenchmarks: Long,
    val totalQueries: Long,
    val totalExecutions: Long,
    val totalFqes: Long,
    val recentActivity: List<ActivityItem>,
    val performanceStats: PerformanceStats,
    val fqeComparison: List<FqePerformanceComparison>
)

data class DetailedMetrics(
    val dateRange: DateRange,
    val executionTrends: List<ExecutionTrend>,
    val resourceUsage: ResourceUsageStats,
    val topQueries: List<QueryPerformance>,
    val failureRates: FailureRateStats
)

data class DateRange(
    val start: String,
    val end: String
)

data class ActivityItem(
    val timestamp: String,
    val type: String, // "BENCHMARK_STARTED", "BENCHMARK_COMPLETED", "QUERY_EXECUTED"
    val description: String,
    val fqeName: String?,
    val benchmarkId: Int?
)

data class PerformanceStats(
    val avgExecutionTimeMs: Double,
    val totalExecutionTimeMs: Long,
    val successRate: Double,
    val queriesPerHour: Double
)

data class FqePerformanceComparison(
    val fqeName: String,
    val avgExecutionTime: Double,
    val totalQueries: Long,
    val successRate: Double
)

data class ExecutionTrend(
    val date: String,
    val totalExecutions: Long,
    val avgExecutionTime: Double,
    val successCount: Long,
    val failureCount: Long
)

data class ResourceUsageStats(
    val avgCpuUsage: Double,
    val maxCpuUsage: Double,
    val avgMemoryUsage: Double,
    val maxMemoryUsage: Double,
    val avgIoSent: Double,
    val avgIoReceived: Double
)

data class QueryPerformance(
    val queryId: Int,
    val queryName: String,
    val avgExecutionTime: Double,
    val executionCount: Long,
    val successRate: Double,
    val fqeName: String
)

data class FailureRateStats(
    val overallFailureRate: Double,
    val failuresByFqe: List<FqeFailureRate>,
    val commonFailureReasons: List<String>
)

data class FqeFailureRate(
    val fqeName: String,
    val failureRate: Double,
    val totalExecutions: Long,
    val failures: Long
)

data class FqeComparisonData(
    val fqeName: String,
    val metrics: FqeMetrics
)

data class FqeMetrics(
    val avgExecutionTime: Double,
    val totalQueries: Long,
    val successRate: Double,
    val avgCpuUsage: Double,
    val avgMemoryUsage: Double,
    val totalIoSent: Long,
    val totalIoReceived: Long
)

data class RecentBenchmark(
    val benchmarkId: Int,
    val benchmarkName: String,
    val executedAt: String,
    val fqeName: String,
    val queryCount: Int,
    val avgExecutionTime: Double,
    val status: String // "COMPLETED", "RUNNING", "FAILED"
)

data class SystemHealth(
    val status: String, // "HEALTHY", "WARNING", "CRITICAL"
    val avgExecutionTimeMs: Double,
    val failureRate: Double,
    val activeBenchmarks: Long,
    val lastUpdated: String
)

