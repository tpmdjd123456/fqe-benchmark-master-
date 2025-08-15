package org.benchmark.dockerStats

import com.github.dockerjava.api.DockerClient
import com.github.dockerjava.api.exception.DockerException
import kotlinx.serialization.json.*
import okhttp3.OkHttpClient
import okhttp3.Request
import kotlin.concurrent.thread


//ToDo: lots of duplicate code. StatsAggregator!
//ToDo: Only unsecured connections working
internal class DockerStatsWebServer(
    initialContainerNames: List<String>,
    private val baseUrl: String
) : DockerStatsAbstract(initialContainerNames) {

    private val jsonParser = Json

    override val dockerClient: DockerClient
        get() = throw UnsupportedOperationException("Not using DockerClient in proxy-based implementation.")

    private var localContainerNames: List<String> = initialContainerNames

    private val httpClient = OkHttpClient()

    @Volatile
    private var measuringThread: Thread? = null

    @Volatile
    private var keepMeasuring: Boolean = false

    // new aggregator copy to mirror the parent's aggregator logic
    private val aggregator = StatsAggregator()

    /**
     * Override the parent's containerNames setter
     */
    override fun setContainerNames(replaceNames: List<String>) {
        super.setContainerNames(replaceNames)
        localContainerNames = replaceNames
    }

    /**
     * Instead of using DockerClient.infoCmd(),
     * just calling /containers to confirm connectivity.
     */
    override fun canConnect(): Boolean {
        return try {
            val request = Request.Builder()
                .url("$baseUrl/containers")
                .build()
            httpClient.newCall(request).execute().use { response ->
                response.isSuccessful
            }
        } catch (ex: DockerException) { // ?
            false
        } catch (ex: Exception) {
            false
        }
    }

    /**
     * Lists all containers by calling GET /containers.
     * The JSON array should be structured like Docker’s standard API,
     * where each object may have "Names" as an array of strings.
     */
    override fun listAllContainerNames(): List<String> {
        val result = mutableListOf<String>()
        val request = Request.Builder()
            .url("$baseUrl/containers")
            .build()

        httpClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) return emptyList()
            val bodyStr = response.body?.string() ?: return emptyList()

            // Parse the response as a JSON array
            val containersJson = jsonParser.parseToJsonElement(bodyStr).jsonArray

            for (containerElement in containersJson) {
                val containerObj = containerElement.jsonObject
                val namesArray = containerObj["Names"]?.jsonArray
                if (namesArray != null) {
                    for (nameElem in namesArray) {
                        result.add(nameElem.jsonPrimitive.content)
                    }
                }
            }
        }
        return result
    }

    /**
     * Start measuring in a background thread (every 5s),
     * replicating the parent's concurrency & aggregator logic.
     */
    override fun startMeasuringContainers() {
        if (keepMeasuring) {
            return
        }
        aggregator.reset()
        keepMeasuring = true

        measuringThread = thread(start = true) {
            while (keepMeasuring) {
                try {
                    // For each container in localContainerNames, fetch stats
                    val containerStatsList = localContainerNames.mapNotNull { name ->
                        try {
                            fetchSingleStatsSnapshot(name)
                        } catch (e: Exception) {
                            null
                        }
                    }
                    aggregator.update(containerStatsList)
                } catch (e: Exception) {
                    // Ignoring failed updated
                }
                Thread.sleep(5000)
            }
        }
    }

    /**
     * Stop measuring and retrieve final aggregator results.
     * Joins the measurement thread first.
     */
    override fun stopMeasuringAndGetResult(): ResultObject {
        keepMeasuring = false
        measuringThread?.join()
        return aggregator.toResultObject()
    }

    /**
     * Equivalent to the parent's fetchSingleStatsSnapshot, but using the HTTP server.
     * This calls /container_stats?ids=<containerName> and parses the first JSON entry.
     */
    private fun fetchSingleStatsSnapshot(containerIdOrName: String): Statistics? {
        val url = "$baseUrl/container_stats?ids=$containerIdOrName"
        val request = Request.Builder().url(url).build()
        httpClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) return null
            val bodyStr = response.body?.string() ?: return null

            // Parse the response as a JSON array
            val statsArr = jsonParser.parseToJsonElement(bodyStr).jsonArray
            if (statsArr.isEmpty()) return null

            // Take the first object from the array
            val statsObj = statsArr[0].jsonObject
            return parseStatsFromJson(statsObj)
        }
    }

    /**
     * Parse the JSON object into a local Statistics data class,
     * capturing fields needed by the aggregator logic.
     */
    private fun parseStatsFromJson(json: JsonObject): Statistics {
        // CPU stats
        val cpuStatsObj = json["cpu_stats"]?.jsonObject ?: buildJsonObject {}
        val cpuUsageObj = cpuStatsObj["cpu_usage"]?.jsonObject ?: buildJsonObject {}
        val totalUsage = cpuUsageObj["total_usage"]?.jsonPrimitive?.longOrNull ?: 0L
        val systemUsage = cpuStatsObj["system_cpu_usage"]?.jsonPrimitive?.longOrNull ?: 0L

        // Memory stats
        val memoryStatsObj = json["memory_stats"]?.jsonObject ?: buildJsonObject {}
        val memUsage = memoryStatsObj["usage"]?.jsonPrimitive?.longOrNull ?: 0L

        // Network stats
        val networksObj = json["networks"]?.jsonObject ?: buildJsonObject {}
        val networkStats = mutableMapOf<String, NetIO>()
        for ((netName, netValue) in networksObj) {
            val netVals = netValue.jsonObject
            val rxBytes = netVals["rx_bytes"]?.jsonPrimitive?.longOrNull ?: 0L
            val txBytes = netVals["tx_bytes"]?.jsonPrimitive?.longOrNull ?: 0L
            networkStats[netName] = NetIO(rxBytes, txBytes)
        }

        return Statistics(
            cpuStats = CPUStats(totalUsage, systemUsage),
            memoryStats = MemoryStats(memUsage),
            networks = networkStats
        )
    }

    /**
     * Data classes that mimic Docker Java's Statistics fields used in aggregator logic.
     */
    private data class Statistics(
        val cpuStats: CPUStats,
        val memoryStats: MemoryStats,
        val networks: Map<String, NetIO>
    )

    private data class CPUStats(
        val totalUsage: Long,
        val systemCpuUsage: Long
    )

    private data class MemoryStats(
        val usage: Long
    )

    private data class NetIO(
        val rxBytes: Long,
        val txBytes: Long
    )

    /**
     * Replicate the parent's aggregator logic to track CPU/memory/net usage.
     */
    private class StatsAggregator {
        // CPU usage percentage tracking
        private var cpuPercentMax: Double = 0.0
        private var cpuPercentSum: Double = 0.0
        private var cpuPercentCount: Long = 0

        // Store the "previous" total container usage and system usage
        private var prevTotalUsage: Long? = null
        private var prevSystemUsage: Long? = null

        // Memory usage tracking (in bytes)
        private var memMax: Long = 0
        private var memSum: Long = 0
        private var memCount: Long = 0

        // Network usage tracking
        private var rxStart: Long? = null
        private var txStart: Long? = null
        private var rxEnd: Long = 0
        private var txEnd: Long = 0

        fun reset() {
            cpuPercentMax = 0.0
            cpuPercentSum = 0.0
            cpuPercentCount = 0

            prevTotalUsage = null
            prevSystemUsage = null

            memMax = 0
            memSum = 0
            memCount = 0

            rxStart = null
            txStart = null
            rxEnd = 0
            txEnd = 0
        }

        fun update(containerStatsList: List<Statistics>) {
            if (containerStatsList.isEmpty()) return

            // Sum CPU usage across all containers
            var totalCpu: Long = 0
            var systemUsage: Long? = null

            // Also sum memory and net usage
            var totalMem: Long = 0
            var totalRx: Long = 0
            var totalTx: Long = 0

            for (stats in containerStatsList) {
                totalCpu += stats.cpuStats.totalUsage
                val sys = stats.cpuStats.systemCpuUsage
                if (sys != 0L && systemUsage == null) {
                    systemUsage = sys
                }
                totalMem += stats.memoryStats.usage

                for (netStats in stats.networks.values) {
                    totalRx += netStats.rxBytes
                    totalTx += netStats.txBytes
                }
            }

            // 1) CPU Usage Percentage
            if (systemUsage != null) {
                // If previous is null, skip the first measurement
                if (prevTotalUsage != null && prevSystemUsage != null) {
                    val cpuDelta = totalCpu - prevTotalUsage!!
                    val systemDelta = systemUsage - prevSystemUsage!!

                    val cpuPercent = if (cpuDelta > 0 && systemDelta > 0) {
                        (cpuDelta.toDouble() / systemDelta.toDouble()) * 100.0
                    } else 0.0

                    if (cpuPercent > cpuPercentMax) cpuPercentMax = cpuPercent
                    cpuPercentSum += cpuPercent
                    cpuPercentCount++
                }
                prevTotalUsage = totalCpu
                prevSystemUsage = systemUsage
            }

            // 2) Memory
            if (totalMem > memMax) memMax = totalMem
            memSum += totalMem
            memCount++

            // 3) Network
            if (rxStart == null || txStart == null) {
                rxStart = totalRx
                txStart = totalTx
            }
            rxEnd = totalRx
            txEnd = totalTx
        }

        fun toResultObject(): ResultObject {
            val cpuAvg = if (cpuPercentCount > 0) cpuPercentSum / cpuPercentCount else 0.0
            val memAverage = if (memCount > 0) memSum / memCount else 0

            val startRx = rxStart ?: 0
            val startTx = txStart ?: 0

            return ResultObject(
                cpuMax = cpuPercentMax.toLong(),
                cpuAvg = cpuAvg.toLong(),
                memMax = memMax,
                memAvg = memAverage,
                recIo = rxEnd - startRx,
                sentIo = txEnd - startTx
            )
        }
    }
}