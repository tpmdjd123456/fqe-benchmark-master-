package org.backend.repository

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.persistence.*
import org.backend.repository.AvailableFQE
import org.springframework.data.jpa.repository.JpaRepository


@Entity
@Table(
    name = "FQE",
    uniqueConstraints = [
        UniqueConstraint(columnNames = ["benchmark_id", "availableFQE_name"])
    ]
)
data class Fqe (
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "benchmark_id")
    var benchmark: Benchmark? = null,

    @ManyToOne(optional = false)
    @JoinColumn(name = "availableFQE_name", referencedColumnName = "name")
    var availableFQE: AvailableFQE,

    var username: String = "",
    var password: String = "",
    var url: String = "",

    @JsonIgnore
    @OneToMany(mappedBy = "fqe", cascade = [CascadeType.ALL], orphanRemoval = true)
    val dockerEngines: MutableList<DockerEngine> = mutableListOf(),
)

interface FqeRepository : JpaRepository<Fqe, Int> {
    fun findAllByBenchmarkId(id: Int): List<Fqe>
}