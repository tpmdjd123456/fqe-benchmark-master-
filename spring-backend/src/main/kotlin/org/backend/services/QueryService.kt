package org.backend.services

import com.opencsv.CSVReader
import org.backend.repository.Query
import org.backend.repository.QueryRepository
import org.springframework.stereotype.Service
import jakarta.persistence.EntityNotFoundException
import org.backend.repository.BenchmarkRepository
import org.backend.repository.QueryPlanRepository
import java.io.File
import java.io.FileNotFoundException
import java.io.FileReader
import java.time.LocalDateTime

@Service
class QueryService (
    private val queryRepository: QueryRepository,
    private val benchmarkRepository: BenchmarkRepository,
    private val resultRepository: org.backend.repository.ResultRepository,
    private val queryPlanRepository: QueryPlanRepository,
) {
    fun countQueries(): Long = queryRepository.count()

    fun getAllQueries(): List<Query> = queryRepository.findAll()

    fun getQueryById(id: Int): Query =
        queryRepository.findById(id).orElseThrow { EntityNotFoundException("Query with ID $id not found") }

    fun createQuery(queryName: String, sqlQuery: String, description: String, benchmarkId: Int): Query {
        val now = LocalDateTime.now()

        if (queryRepository.findByQueryName(queryName).isPresent) {
            throw IllegalArgumentException("Query with name '$queryName' already exists")
        }

        val benchmark = benchmarkRepository.findFullById(benchmarkId).orElseThrow {
            EntityNotFoundException("Benchmark with ID $benchmarkId not found!")
        }

        val query = Query(
            queryName = queryName,
            sql_query = sqlQuery,
            description = description,
            benchmark = benchmark,
            created_at = now,
            updated_at = now)
        return queryRepository.save(query)
    }

    fun updateQuery(id: Int, queryName: String, sqlQuery: String, description: String): Query {
        if (!queryRepository.existsById(id)) {
            throw EntityNotFoundException("Query with ID $id not found")
        }

        val query = getQueryById(id)
        query.queryName = queryName
        query.sql_query = sqlQuery
        query.description = description
        query.updated_at = LocalDateTime.now()
        return queryRepository.save(query)
    }

    fun deleteQuery(id: Int) {
        if (!queryRepository.existsById(id)) {
            throw EntityNotFoundException("Query with ID $id not found")
        }

        val query = getQueryById(id)

        // Delete all related results first to avoid foreign key constraint violation
        val relatedResults = resultRepository.findAllByQueryId(id)
        resultRepository.deleteAll(relatedResults)

        // Delete all related query plans to avoid foreign key constraint violation
        val relatedQueryPlans = queryPlanRepository.findByQueryId(id)
        queryPlanRepository.deleteAll(relatedQueryPlans)

        queryRepository.delete(query)
    }

//    fun loadCsvAndInsertData(filePath: String) {
//        val file = File(filePath)
//
//        if (!file.exists()) {
//            throw FileNotFoundException("File at $filePath not found!")
//        }
//
//        CSVReader(FileReader(file)).use { reader ->
//            reader.forEachIndexed { index, line ->
//
//                if (index == 0) return@forEachIndexed
//
//                if (line.size == 3) {
//                    val queryName = line[0]
//                    val sqlQuery = line[1]
//                    val description = line[2]
//                    val querySet = Query(
//                        queryName = queryName,
//                        sql_query = sqlQuery,
//                        description = description,
//                    )
//                    queryRepository.save(querySet)
//                }
//                else{
//                    println("Invalid line: $line")
//                }
//            }
//        }
//    }
}
