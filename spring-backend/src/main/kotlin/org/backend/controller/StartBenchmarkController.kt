package org.backend.controller


import org.slf4j.LoggerFactory
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.*
import reactor.core.publisher.*
import java.time.Duration
import java.util.*
import java.util.concurrent.ConcurrentHashMap
import kotlinx.coroutines.*
import org.backend.repository.Benchmark
import org.backend.repository.Fqe
import org.backend.services.BenchmarkService
import org.backend.services.ResultService
import org.backend.services.FqeService
import org.backend.services.QueryPlanService
import org.springframework.http.ResponseEntity
import java.time.LocalDateTime
import org.benchmark.executeBenchmark
import org.benchmark.Config



//ToDo: Names need to be changed since there are no more subprocesses called, only coroutines
data class SubProcessInfo(
    var job: Job,
    val benchConfig: Int,
    var startDate: LocalDateTime,
    val processor: Sinks.Many<String> = Sinks.many().multicast().onBackpressureBuffer(),
    val recentLogs: MutableList<String> = mutableListOf(),
    var percentageStatus: Double
)

@RestController
class StartBenchmarkController(
    private val resultService: ResultService,
    private val benchmarkService: BenchmarkService,
    private val fqeService: FqeService,
    private val queryPlanService: QueryPlanService,
) {

    companion object {
        private val logger = LoggerFactory.getLogger(BenchmarkController::class.java)
    }

    private val benchmarkScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val subProcesses = ConcurrentHashMap<String, SubProcessInfo>()

    private fun savePlanWrapper(queryPlan: String, queryId: Int, fqeName: String, benchmarkId: Int) {
        try {
            logger.info("Attempting to save query plan for query $queryId, FQE $fqeName, benchmark $benchmarkId")
            logger.info("Query plan (first 200 chars): ${queryPlan.take(200)}")
            val savedPlan = queryPlanService.generateQueryPlanSaveBenchmark(queryPlan, queryId, fqeName, benchmarkId)
            logger.info("Successfully saved query plan with ID: ${savedPlan.id}")
        } catch (ex: Exception) {
            logger.error("Failed to save query plan for query $queryId: ${ex.message}", ex)
        }
    }

    @PostMapping("/start-benchmark/{id}/fqe/{fqeId}")
    fun startSubprocess(@PathVariable id: Int, @PathVariable fqeId: Int): String {
        val subprocessId = UUID.randomUUID().toString()
        val benchmark    = benchmarkService.getBenchmarkByIdStart(id)
        val fqe          = fqeService.getByIdFull(fqeId)

        val subprocessInfo = SubProcessInfo(
            job                 = Job(), // Placeholder job, will be replaced
            benchConfig         = id,
            startDate           = LocalDateTime.now(),
            percentageStatus    = 0.0,
        )
        
        subProcesses[subprocessId] = subprocessInfo

        val job = benchmarkScope.launch {
            val sp = subProcesses[subprocessId]!!

            try {
                logger.info("Starting benchmark <$subprocessId> (config=$id)")

                val cfg = createConfig(benchmark, fqe)

                fun logMessage(message: String): Any {
                    sp.processor.tryEmitNext(message)
                    synchronized(sp.recentLogs) {
                        sp.recentLogs.add(message)
                        if (sp.recentLogs.size > 50) {
                            sp.recentLogs.removeAt(0)
                        }
                    }
                    return Unit
                }

                val runs = executeBenchmark(
                    benchmark.id,
                    benchmark.query_interval,
                    benchmark.repetitions,
                    cfg,
                    ::logMessage,
                    update = { pct -> sp.percentageStatus = pct },
                    savePlan = ::savePlanWrapper
                )

                sp.processor.tryEmitComplete()

                runs.forEach { run ->
                    resultService.createResultsFromInput(
                        benchmark,
                        run.fqe,
                        run.results
                    )
                }

                logger.info("Benchmark <$subprocessId> finished")
            } catch (_: CancellationException) {
                logger.warn("Benchmark <$subprocessId> cancelled by client")
            } catch (ex: Exception) {
                logger.error("Benchmark <$subprocessId> failed", ex)
            } finally {
                subProcesses.remove(subprocessId)
            }
        }

        subprocessInfo.job = job

        return subprocessId
    }


    private fun createConfig(benchmark: Benchmark, fqe: Fqe): Config {
        val queryList = benchmark.queries
            .map {
                Config.Query(
                    it.id,
                    it.sql_query
                        .lines()
                        .filterNot {
                            it2 -> it2.trimStart().startsWith("--")
                        }
                        .joinToString ( " " )
                        .replace(Regex("\\s+"), " ")
                        .trim()
                )
            }
        val fqeList =
                Config.FqeSetup(
                    fqe.availableFQE.name,
                    fqe.username,
                    fqe.password,
                    fqe.url,
                    fqe.dockerEngines.map{
                        it1 -> Config.DockerConnection(
                            it1.mode.toString(),
                            it1.username,
                            it1.password,
                            it1.url,
                            it1.tls,
                            it1.containerNames
                        )
                    }
                )

        return Config(benchmark.id, queryList, fqeList)
    }

    @GetMapping("stream/{id}/status", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
    fun streamSubprocessStatus(@PathVariable id: String): Flux<Double> {
        val subprocessInfo = subProcesses[id] ?: return Flux.empty()
        
        return Flux.concat(
            Flux.just(subprocessInfo.percentageStatus), // Current status immediately
            Flux.interval(Duration.ofSeconds(1))
                .map { subprocessInfo.percentageStatus }
                .distinctUntilChanged()
        )
        .takeUntil { it >= 100.0 || ! subProcesses.containsKey(id) }
    }

    @GetMapping("stream/{id}", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
    fun streamSubprocessOutput(@PathVariable id: String): Flux<String> {
        val subprocessInfo = subProcesses[id] ?: return Flux.empty()
        
        val subscriberSink = Sinks.many().unicast().onBackpressureBuffer<String>()
        
        synchronized(subprocessInfo.recentLogs) {
            subprocessInfo.recentLogs.forEach { log ->
                subscriberSink.tryEmitNext(log)
            }
        }
        
        val subscription = subprocessInfo.processor.asFlux()
            .subscribe(
                { message -> subscriberSink.tryEmitNext(message) },
                { error -> subscriberSink.tryEmitError(error) },
                { subscriberSink.tryEmitComplete() }
            )
        
        return subscriberSink.asFlux()
            .doOnCancel { subscription.dispose() }
    }

    @GetMapping("/available_streams")
    fun getAvailableStreams(): Map<String, String> {
        return subProcesses.map { it.key to it.value.startDate.toString() }.toMap()
    }

    @GetMapping("availble_streams/{id}")
    fun getStreamsOfBenchmarkConfig(@PathVariable id: Int): String {
        return subProcesses.entries.find { it.value.benchConfig == id}?.key?: "No subprocess found for benchmark config ID $id"
    }

    @GetMapping("/subprocess/{id}/status")
    fun getSubprocessStatus(@PathVariable id: String): ResponseEntity<Map<String, Any>> {
        val subprocessInfo = subProcesses[id]
        return if (subprocessInfo != null) {
            ResponseEntity.ok(mapOf(
                "exists" to true,
                "progress" to subprocessInfo.percentageStatus,
                "startDate" to subprocessInfo.startDate.toString(),
                "benchmarkId" to subprocessInfo.benchConfig
            ))
        } else {
            ResponseEntity.ok(mapOf("exists" to false))
        }
    }

    @DeleteMapping("/kill-subprocess/{id}")
    fun killSubprocess(@PathVariable id: String): ResponseEntity<String> {
        val subprocessInfo = subProcesses[id]
        return if (subprocessInfo != null) {
            try{subprocessInfo.job.cancel()} catch (_: Exception) {}
            subProcesses.remove(id)
            ResponseEntity.ok("Subprocess with id $id has been killed.")
        } else {
            ResponseEntity.notFound().build()
        }
    }

}
