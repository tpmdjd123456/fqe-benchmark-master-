package org.benchmark

import kotlinx.serialization.Serializable


@Serializable
data class Query(
    val queryId: Int,
    var query: String
)


data class Run(
    val setupID: Int,
    val executed: String,
    val fqe: String,
    val results: List<Result>
)

data class Result(
    val queryID: Int,
    val executionTime: Long,
    val failed: Boolean,
    val recIO: Long,
    val sentIO: Long,
    val avgCPU: Long,
    val maxCPU: Long,
    val avgMem: Long,
    val maxMem: Long
)

@Serializable
data class Config(
    val benchmarkId: Int,
    val queries: List<Query>,
    val fqeSetup: FqeSetup,
) {
    @Serializable
    data class Query(
        val queryId: Int,
        val query: String
    )
    @Serializable
    data class FqeSetup(
        override val availableFqeName: String,
        val username: String,
        val password: String,
        val url: String,
        val dockerConnection: List<DockerConnection> = emptyList()
    ) : FqeName
    @Serializable
    data class QueryFqe (
        override val availableFqeName: String,
        val username: String,
        val password: String,
        val url: String,
        val query: String
    ) : FqeName
    @Serializable
    data class DockerConnection(
        val mode: String,
        val username: String,
        val password: String,
        val url: String,
        val tls: Boolean,
        val containerNames: List<String> = emptyList()
    )
}

interface FqeName  { val availableFqeName: String }