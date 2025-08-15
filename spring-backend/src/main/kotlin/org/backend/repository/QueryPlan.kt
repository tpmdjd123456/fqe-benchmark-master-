package org.backend.repository

import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository
import java.time.LocalDateTime

@Entity
@Table(name = "QueryPlan")
data class QueryPlan(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    @Column(columnDefinition = "TEXT")
    var description: String = "",

    @ManyToOne
    var fqe: Fqe? = null,

    @ManyToOne
    var query: Query? = null,

    @ManyToOne
    var benchmark: Benchmark? = null,

    @Column(columnDefinition = "TEXT")
    var rawQueryPlan: String = "",

    @OneToOne
    var nodeEntity: NodeEntity? = null,

    var created_at: LocalDateTime = LocalDateTime.now()
)

interface QueryPlanRepository : JpaRepository<QueryPlan, Int> {
    fun findByBenchmarkId(benchmarkId: Int) : List<QueryPlan>
    fun findByQueryId(queryId: Int) : List<QueryPlan>
}

