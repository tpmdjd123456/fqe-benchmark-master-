package org.backend.repository

import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository

@Entity
@Table(name = "DockerContainer")
data class DockerContainer(
    @Id
    val containerName: String = "",
)

interface DockerContainerRepository: JpaRepository<DockerContainer, String>