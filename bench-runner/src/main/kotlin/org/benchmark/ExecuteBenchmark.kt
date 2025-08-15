package org.benchmark
import kotlinx.coroutines.coroutineScope
import java.sql.Timestamp
import java.util.*
import java.util.logging.Logger
import kotlin.reflect.KFunction1
import kotlin.reflect.KFunction4
import kotlinx.coroutines.delay
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.TimeoutCancellationException
import java.util.concurrent.TimeUnit

private val queryTimeoutMs = TimeUnit.HOURS.toMillis(2)

suspend fun executeBenchmark(
    benchmarkId:   Int,
    queryInterval: Int,
    repetitions:   Int,
    tConfig:       Config,
    f:             KFunction1<String, Any>,
    update:        Function1<Double, Unit>,
    savePlan:      KFunction4<String, Int, String, Int, Unit>,
): MutableList<Run> = coroutineScope {

    val logger: Logger = Logger.getLogger("Execute Benchmark")

    logger.info("Starting benchmark workload for ${tConfig.fqeSetup.availableFqeName}")
    logger.info("Query interval: $queryInterval")
    logger.info("Repetitions: $repetitions")

    f("Starting benchmark workload for ${tConfig.fqeSetup.availableFqeName}")
    f("Query interval: $queryInterval")
    f("Repetitions: $repetitions")


    val totalQueries    = tConfig.queries.size * repetitions
    val step            = 100.0 / totalQueries
    val progressPoints  = ((0 until totalQueries).map { it * step } + 100.0)
        .map { "%.2f".format(Locale.US, it) }
    var progressIndex   = 0

    val queries             = tConfig.queries.map { Query(it.queryId, it.query) }
    val connector = jdbcConnector(tConfig.fqeSetup.availableFqeName)

    logger.info("Starting FQE: ${connector.name}")
    f("Starting FQE: ${connector.name}")

    val fqeSetup        = tConfig.fqeSetup
    val stats           = StatsCollector(fqeSetup)
    val allRuns         = mutableListOf<Run>()
    var exceptions      = 0

    connector.setUpConnection(
        fqeSetup.url,
        fqeSetup.username.ifBlank { null },
        fqeSetup.password.ifBlank { null },
    )

    logger.info("Connection to ${fqeSetup.availableFqeName} established")
    f("Connection to ${fqeSetup.availableFqeName} established")


    logger.info("About to start $repetitions repetitions with ${queries.size} queries each")
    f("About to start $repetitions repetitions with ${queries.size} queries each")

    repeat(repetitions) { rep ->
        val repNumber = rep + 1
        logger.info("Starting repetition $repNumber of $repetitions")
        f("Starting repetition $repNumber of $repetitions")

        val results = mutableListOf<Result>()

        for ((queryIndex, query) in queries.withIndex()) {
            val queryNumber = queryIndex + 1
            logger.info("Starting query $queryNumber/${queries.size} (ID: ${query.queryId}) in repetition $repNumber")
            f("Starting query $queryNumber/${queries.size} (ID: ${query.queryId}) in repetition $repNumber")

            f("<Ctrl><Progress>${progressPoints[progressIndex]}</Progress></Ctrl>")

            stats.start()

            val (durationMs, failed) = try {
                val queryTransformed = runPythonScriptFromResources("/transform.py", query.query, matchFqe(fqeSetup))
                val (startTs, endTs) = withTimeoutOrNull(queryTimeoutMs) {
                    if (rep == 0) {
                        try {
                            val queryPlan = connector.getQueryPlan(queryTransformed)
                            logger.info("Generated query plan for query ${query.queryId}: ${queryPlan.take(100)}...")
                            savePlan(queryPlan, query.queryId, tConfig.fqeSetup.availableFqeName, benchmarkId)
                            logger.info("Successfully saved query plan for query ${query.queryId}")
                        } catch (ex: Exception) {
                            logger.warning("Failed to generate/save query plan for query ${query.queryId}: ${ex.message}")
                            f("Failed to generate query plan: ${ex.message}")
                        }
                    }
                    connector.executeQuery(queryTransformed) { consoleOutput ->
                        f(consoleOutput)
                    }
                }!!     //?     We should throw the same exception, but import issues do not allow it

                Pair(endTs.time - startTs.time, false)

            } catch (ex: Exception) {
                exceptions++
                logger.warning("Error executing query ${query.queryId}: ${ex.message}")
                logger.warning(ex.stackTraceToString())
                logger.warning("Problematic SQL: ${query.query}")
                f("Error executing query: ${query.queryId}")

                Pair(0L, true)
            }


            val collected = stats.parseStats(stats.stop())

            results += Result(
                queryID   = query.queryId,
                executionTime  = durationMs,
                failed    = failed,
                recIO     = collected.recIo,
                sentIO    = collected.sentIo,
                avgCPU    = collected.cpuAvg,
                maxCPU    = collected.cpuMax,
                avgMem    = collected.memAvg,
                maxMem    = collected.memMax,
            )

            progressIndex++
            update(progressPoints[progressIndex].toDouble())

            logger.info("Completed query $queryNumber/${queries.size} (ID: ${query.queryId}) in repetition $repNumber. Delaying ${queryInterval}s before next query")
            delay(1_000L * queryInterval)
        }

        logger.info("Completed repetition $repNumber of $repetitions")
        f("Completed repetition $repNumber of $repetitions")

        allRuns += Run(
            setupID  = 1,
            executed = Timestamp(System.currentTimeMillis()).toString(),
            fqe      = connector.name,
            results  = results,
        )
    }

    try {
        connector.closeConnection()
    } catch (_: Exception) {
        exceptions++
    }

    logger.info("Benchmark completed. Total repetitions: $repetitions, Total queries per repetition: ${queries.size}, Total runs: ${allRuns.size}")
    logger.info("Total Exceptions: $exceptions")
    f("Benchmark completed. Total repetitions: $repetitions, Total queries per repetition: ${queries.size}, Total runs: ${allRuns.size}")
    f("Total Exceptions: $exceptions")

    allRuns
}