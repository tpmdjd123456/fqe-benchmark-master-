package org.backend.controller

import jakarta.persistence.EntityNotFoundException
import org.backend.services.QueryService
import org.backend.repository.Query
import org.backend.utils.logger
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/query")
class QueryController(private val queryService: QueryService) {

    private val logger = logger<QueryController>()



    @PostMapping("/load")
    fun loadData(@RequestBody request: FilePathRequest): ResponseEntity<String> {
        return try {
            logger.info("Loading Data")
            //queryService.loadCsvAndInsertData(request.filePath)
            ResponseEntity.ok("Data loaded successfully!")
        } catch (e: Exception) {
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("Error: ${e.message}")
        }
    }

    @GetMapping("/get/all")
    fun getAllQueries(): ResponseEntity<List<Query>> {
        logger.info("Getting all queries")
        return ResponseEntity.ok(queryService.getAllQueries())
    }

    @GetMapping("/get/{id}")
    fun getQueryById(@PathVariable id: Int): ResponseEntity<Query> {
        logger.info("Getting query by id: $id")
        return try {
            ResponseEntity.ok(queryService.getQueryById(id))
        } catch (e: EntityNotFoundException) {
            logger.error("Query not found")
            ResponseEntity.notFound().build()
        }
    }

    @PostMapping("/create")
    fun createQuery(@RequestBody query: QueryRequest): ResponseEntity<Query> {
        logger.info("Creating query")
        return ResponseEntity.ok(queryService.createQuery(query.queryName, query.sqlQuery, query.description, query.benchmarkId))
    }

    @PutMapping("/update/{id}")
    fun updateQuery(@PathVariable id: Int, @RequestBody query: QueryRequest): ResponseEntity<Query> {
        logger.info("Updating query with id: $id")
        return try {
            ResponseEntity.ok(queryService.updateQuery(id, query.queryName, query.sqlQuery, query.description))
        } catch (e: EntityNotFoundException) {
            logger.error("Query not found")
            ResponseEntity.notFound().build()
        }
    }

    @DeleteMapping("/delete/{id}")
    fun deleteQuery(@PathVariable id: Int): ResponseEntity<Any> {
        logger.info("Deleting query with id: $id")
        return try {
            queryService.deleteQuery(id)
            ResponseEntity.noContent().build()
        } catch (e: EntityNotFoundException) {
            logger.error("Query not found")
            ResponseEntity.notFound().build()
        } catch (e: Exception) {
            logger.error("Error deleting query")
            ResponseEntity.badRequest().body(e.message)
        }
    }
}

data class QueryRequest(val queryName: String, val sqlQuery: String, val description: String, val benchmarkId: Int)
