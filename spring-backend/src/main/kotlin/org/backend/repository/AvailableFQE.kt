package org.backend.repository

import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository
import java.util.Optional

@Entity
@Table(name = "AvailableFQE")
data class AvailableFQE(
    @Id
    var name: String = "",

//    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
//    val id: Int = 0,
//
//    @Column(name = "fqe_name")
//    var fqeName: String = ""
)

interface AvailableFQERepository : JpaRepository<AvailableFQE, String>{
    fun findByName(name: String): Optional<AvailableFQE>
}
