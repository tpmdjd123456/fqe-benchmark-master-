package org.backend.controller

import jakarta.persistence.EntityNotFoundException
import org.backend.services.QueryPlanService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import org.backend.repository.ResultRepository
import org.backend.utils.logger



@RestController
@RequestMapping("/queryplan")
class QueryPlanController(
    private val queryPlanService: QueryPlanService
) {

    private val logger = logger<QueryPlanController>()


    @GetMapping("/get/{id}")
    fun getQueryPlan(@PathVariable id: Int): ResponseEntity<Map<String, Any>> {
        val queryPlan = queryPlanService.getQueryPlan(id)
        return if (queryPlan != null) {
            ResponseEntity.ok(queryPlan)
        } else {
            ResponseEntity.notFound().build()
        }
    }

    @GetMapping("/all/{benchmarkId}")
    fun getAll(@PathVariable benchmarkId: Int): ResponseEntity<List<Map<String, Any>>> {
        try {
            val plans = queryPlanService.getQueryPlansByBenchmark(benchmarkId)
            return ResponseEntity.ok(plans)
        } catch (e: EntityNotFoundException) {
            return ResponseEntity.notFound().build()
        } catch (e: Exception) {
            logger.error(e.message, e)
            return ResponseEntity.badRequest().build()
        }
    }

    //Optionally generate queryplan before running benchmark
    @PostMapping("/generate")
    fun createQueryPlan(@RequestBody generateQueryPlan: QueryPlanRequestDTO): ResponseEntity<Any> {
        try {
            val plan = queryPlanService.generateQueryPlan(generateQueryPlan.queryId, generateQueryPlan.fqeId)

            val savedPlan = queryPlanService.generateQueryPlanSave(
                plan,
                generateQueryPlan.queryId,
                generateQueryPlan.fqeId,
                generateQueryPlan.benchmarkId
            )
            return ResponseEntity.ok(savedPlan)
        } catch (e: EntityNotFoundException) {
            return ResponseEntity.notFound().build()
        }
        catch (e: Exception) {
            logger.error(e.message, e)
            return ResponseEntity.badRequest().build()
        }
    }

    data class QueryPlanRequestDTO(val benchmarkId: Int, val fqeId: Int, val queryId: Int)
}