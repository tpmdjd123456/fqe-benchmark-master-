package org.backend.repository

import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.repository.query.Param
import org.springframework.data.domain.Pageable
import java.time.LocalDateTime

@Entity
@Table(name = "Result")
data class Result(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    @ManyToOne
    @JoinColumn(name = "benchmark_id", nullable = false)
    val benchmark: Benchmark? = null,

    @ManyToOne
    @JoinColumn(name = "query", nullable = false)
    val query_id: Query? = null,

    @ManyToOne
    @JoinColumn(name = "available_FQE", nullable = false)
    val availableFQE: AvailableFQE? = null,

    @OneToOne
    @JoinColumn(name = "queryPlan_id", nullable = true) // Nullable, as it is only created if needed
    var queryPlan: QueryPlan? = null,

    val failed: Boolean = false,

    val execution_time: Long = 0,
    val sent_data: Long = 0,
    val received_data: Long = 0,
    val avg_cpu: Long = 0,
    val avg_mem: Long = 0,

    val created_at: LocalDateTime = LocalDateTime.now()
)

interface ResultRepository : JpaRepository<Result, Int> {
    fun findAllByBenchmarkId(benchmarkId: Int): List<Result>
    @org.springframework.data.jpa.repository.Query("SELECT r FROM Result r WHERE r.query_id.id = :queryId")
    fun findAllByQueryId(@org.springframework.data.repository.query.Param("queryId") queryId: Int): List<Result>

    @org.springframework.data.jpa.repository.Query("""
        SELECT new org.backend.repository.ParsedResultStatsDTO(
            r.availableFQE.name,
            r.query_id.id,
            AVG(r.execution_time),
            AVG(r.sent_data),
            AVG(r.received_data),
            AVG(r.avg_cpu),
            AVG(r.avg_mem)
        )
        FROM Result r
        WHERE r.benchmark.id = :benchmarkId
        GROUP BY r.availableFQE.name, r.query_id.id
    """)
    fun findStatsByBenchmarkId(@Param("benchmarkId") benchmarkId: Int): List<ParsedResultStatsDTO>

    @org.springframework.data.jpa.repository.Query("""
        SELECT new org.backend.repository.FailedResultsDTO(
            r.query_id.id,
            r.availableFQE.name,
            COUNT( CASE WHEN r.failed = true THEN 1 ELSE NULL END) AS failedCount,
            COUNT( CASE WHEN r.failed = false THEN 1 ELSE NULL END) AS successCount
        )
        FROM Result r
        GROUP BY r.query_id.id, r.availableFQE.name
    """)
    fun getFailedResultsByBenchmarkId(benchmarkId: Int): List<FailedResultsDTO>

    // Dashboard-specific query methods
    @org.springframework.data.jpa.repository.Query("SELECT r FROM Result r ORDER BY r.created_at DESC")
    fun findRecentResults(pageable: Pageable): List<Result>
    
    fun countByFailedFalse(): Long
    fun countByFailedTrue(): Long
}

data class FailedResultsDTO(
    val queryId: Int,
    val availableFQEName: String,
    val failedCount: Long,
    val successCount: Long,
)

data class ParsedResultStatsDTO(
    val availableFQEName: String,
    val queryId: Int,
    var averageExecutionTime: Double,
    var averageSentData: Double,
    var averageReceivedData: Double,
    val averageAvgCpu: Double,
    var averageAvgMem: Double,
)