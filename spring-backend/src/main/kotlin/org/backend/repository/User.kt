package org.backend.repository

import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository

@Entity
@Table(name = "users")
data class User (
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,

    @Column(unique = true)
    val username: String = "",
    val password: String = ""
)

interface UserRepository : JpaRepository<User, Long> {
    fun findByUsername(username: String): User?
}