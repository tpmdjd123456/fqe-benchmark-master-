package org.backend.services

import jakarta.persistence.EntityNotFoundException
import org.backend.repository.*
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.backend.utils.Parser.*
import org.benchmark.Config
import org.benchmark.getQueryPlanFQE
import java.time.LocalDateTime

@Service
class QueryPlanService(
    private val queryPlanRepository: QueryPlanRepository,
    private val nodeRepository: NodeRepository,
    private val fqeService: FqeService,
    private val benchmarkService: BenchmarkService,
    private val queryService: QueryService,
    private val fqeRepository: FqeRepository,
    private val queryRepository: QueryRepository,
) {


    @Transactional
    fun getQueryPlan(queryPlanId: Int): Map<String, Any>? {
        val queryPlan = queryPlanRepository.findById(queryPlanId).orElse(null)
        return queryPlan?.let {
            mapOf(
                "id" to it.id,
                "description" to it.description,
                "created_at" to it.created_at,
                "rawQueryPlan" to it.rawQueryPlan,
                "nodes" to (it.nodeEntity ?: emptyMap<String, Any>()),
                "fqe" to (it.fqe?.let { fqe -> mapOf(
                    "id" to fqe.id,
                    "availableFQE" to mapOf("name" to fqe.availableFQE.name)
                )} ?: emptyMap<String, Any>()),
                "query" to (it.query?.let { query -> mapOf(
                    "id" to query.id,
                    "queryName" to query.queryName
                )} ?: emptyMap<String, Any>())
            )
        }
    }

    @Transactional
    fun getQueryPlansByBenchmark(benchmarkId: Int): List<Map<String, Any>> {
        val plans = queryPlanRepository.findByBenchmarkId(benchmarkId)
        return plans.map { mapOf(
            "id" to it.id,
            "description" to it.description,
            "created_at" to it.created_at,
            "rawQueryPlan" to it.rawQueryPlan,
            "nodes" to (it.nodeEntity ?: emptyMap<String, Any>()),
            "fqe" to (it.fqe?.let { fqe -> mapOf(
                "id" to fqe.id,
                "availableFQE" to mapOf("name" to fqe.availableFQE.name)
            )} ?: emptyMap<String, Any>()),
            "query" to (it.query?.let { query -> mapOf(
                "id" to query.id,
                "queryName" to query.queryName
            )} ?: emptyMap<String, Any>())
        ) }
    }

    @Transactional
    fun generateQueryPlanSaveBenchmark(queryPlan: String, queryId: Int, fqeName: String, benchmarkId: Int): QueryPlan{
        val fqe = fqeService.getAllByBenchmark(benchmarkId).find { it.availableFQE.name == fqeName }
            ?: throw EntityNotFoundException("FQE with name '$fqeName' not found for benchmark $benchmarkId")
        val benchmark = benchmarkService.getBenchmarkByIdStart(benchmarkId)
        val query = queryService.getQueryById(queryId)
        
        val cleanedPlan = QueryPlanParser.cleanQueryPlan(queryPlan)
        val (parsedNode, _) = QueryPlanParser.parseQueryPlan(cleanedPlan)

        val queryPlan = QueryPlan(
            description = "Query Plan for Query ID: $queryId",
            rawQueryPlan = queryPlan,
            fqe = fqe,
            query = query,
            benchmark = benchmark,
            created_at = LocalDateTime.now(),
            nodeEntity = createNodeStructure(parsedNode)
        )
        return queryPlanRepository.save(queryPlan)
    }

    @Transactional
    fun generateQueryPlan(queryId: Int, fqeId: Int): String {
        val fqe = fqeRepository.findById(fqeId).orElse(null)
            ?: throw EntityNotFoundException("FQE with ID $fqeId not found")
        val query = queryRepository.findById(queryId).orElse(null)
            ?: throw EntityNotFoundException("Query with ID $queryId not found")
        val fqeConfig = Config.QueryFqe(
            availableFqeName = fqe.availableFQE.name,
            username = fqe.username,
            password = fqe.password,
            url = fqe.url,
            query = query.sql_query
        )
        return getQueryPlanFQE(fqeConfig)
    }

    @Transactional
    fun generateQueryPlanSave(queryPlan: String, queryId: Int, fqeId: Int, benchmarkId: Int): QueryPlan{
        val fqe = fqeService.getById(fqeId)
        val benchmark = benchmarkService.getBenchmarkByIdStart(benchmarkId)
        val query = queryService.getQueryById(queryId)
        val cleanedPlan = QueryPlanParser.cleanQueryPlan(queryPlan)
        val (parsedNode, _) = QueryPlanParser.parseQueryPlan(cleanedPlan)

        val queryPlan = QueryPlan(
            description = "Query Plan for Query ID: $queryId",
            rawQueryPlan = queryPlan,
            fqe = fqe,
            query = query,
            benchmark = benchmark,
            created_at = LocalDateTime.now(),
            nodeEntity = createNodeStructure(parsedNode)
        )
        return queryPlanRepository.save(queryPlan)
    }



    private fun createNodeStructure(node: Node?, parent: NodeEntity? = null): NodeEntity {
        val savedNode = nodeRepository.save(
            NodeEntity(
                keyword = node?.keyword ?: "",
                description = node?.description ?: "",
                parent = parent,
            )
        )

        // Recursively create and save all child nodes
        node?.children?.forEach { childNode ->
            createNodeStructure(childNode, savedNode)
        }

        return savedNode
    }

}



