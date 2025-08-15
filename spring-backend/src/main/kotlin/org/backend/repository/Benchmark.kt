package org.backend.repository

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.persistence.*
import jakarta.validation.constraints.Min
import org.springframework.data.jpa.repository.JpaRepository
import java.time.LocalDateTime
import java.util.Optional
import org.springframework.data.jpa.repository.EntityGraph

@Entity
@Table(name = "Benchmark")
data class Benchmark (
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,
    var name: String = "",

    @Column(length = 1000)
    var description: String = "",

    @field:Min(1)
    var repetitions: Int = 1,
    @field:Min(0)
    var query_interval: Int = 0,

    @OneToMany(mappedBy = "benchmark",
        cascade = [CascadeType.ALL],
        orphanRemoval = true
    )
    var fqes: MutableSet<Fqe> = mutableSetOf(),

    @OneToMany(
        mappedBy = "benchmark",
        cascade = [CascadeType.ALL],
        orphanRemoval = true
    )
    @JsonIgnore
    var queries: MutableSet<Query> = mutableSetOf(),

    var created_at: LocalDateTime = LocalDateTime.now(),
    var updated_at: LocalDateTime = created_at,
)

interface BenchmarkRepository : JpaRepository<Benchmark, Int> {
    @EntityGraph(attributePaths = [
        "fqes",
        "fqes.availableFQE",
        "queries"
    ])
    fun findByName(name: String): Optional<Benchmark>
    @EntityGraph(attributePaths = [
        "fqes",
        "fqes.availableFQE",
        "queries"
    ])
    fun findFullById(id: Int): Optional<Benchmark>
    override fun findById(id: Int): Optional<Benchmark>
    fun deleteBenchmarkById(id: Int)
}