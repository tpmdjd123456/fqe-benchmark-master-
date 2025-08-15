package org.backend.repository

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository
import java.util.Optional

enum class ConnectionMode {
    LOCALHOST,
    EXPOSED_DOCKER_DAEMON,
    STATS_SERVER
}

@Entity
@Table(name = "DockerEngine")
data class DockerEngine (
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    var nodeName: String = "",

    @Enumerated
    var mode: ConnectionMode = ConnectionMode.LOCALHOST,

    var username: String = "",
    var password: String = "",
    var url: String = "",
    var tls: Boolean = false,

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
        name = "docker_engine_container_names",
        joinColumns = [JoinColumn(name = "docker_engine_id")]
    )
    @Column(name = "container_name")
    var containerNames: MutableList<String> = mutableListOf(),

    @JsonIgnore
    @ManyToOne @JoinColumn(name = "fqe_id")
    var fqe: Fqe? = null
)

interface DockerEngineRepository : JpaRepository<DockerEngine, Int> {
    fun findByFqe_Id(fqeId: Int): List<DockerEngine>
    fun countByFqe_Id(fqeId: Int): Long
}