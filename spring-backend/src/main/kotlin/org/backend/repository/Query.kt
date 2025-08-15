package org.backend.repository

import jakarta.persistence.*
import kotlinx.serialization.Serializable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.EntityGraph
import java.time.LocalDateTime
import kotlinx.serialization.KSerializer
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import java.util.*

@Entity
@Table(name = "Query")
data class Query(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    var queryName: String = "",

    @Lob
    var sql_query: String = "",

    @Lob
    var description: String = "",

    @ManyToOne
    @JoinColumn(name = "benchmark_id")
    val benchmark: Benchmark,

    @Serializable(with = LocalDateTimeSerializer::class)
    var created_at: LocalDateTime = LocalDateTime.now(),

    @Serializable(with = LocalDateTimeSerializer::class)
    var updated_at: LocalDateTime = created_at
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (javaClass != other?.javaClass) return false
        other as Query
        return id == other.id
    }

    override fun hashCode(): Int {
        return id
    }
}

interface QueryRepository : JpaRepository<Query, Int>{

    fun findByQueryName(queryName: String): Optional<Query>
    
    @EntityGraph(attributePaths = [
        "benchmark",
        "benchmark.fqes", 
        "benchmark.fqes.availableFQE"
    ])
    override fun findAll(): List<Query>
}

object LocalDateTimeSerializer : KSerializer<LocalDateTime> {
    override val descriptor: SerialDescriptor =
        PrimitiveSerialDescriptor("LocalDateTime", PrimitiveKind.STRING)

    override fun serialize(encoder: Encoder, value: LocalDateTime) {
        encoder.encodeString(value.toString())
    }

    override fun deserialize(decoder: Decoder): LocalDateTime {
        return LocalDateTime.parse(decoder.decodeString())
    }
}
