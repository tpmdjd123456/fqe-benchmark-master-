package org.benchmark.dockerStats

import com.github.dockerjava.api.DockerClient
import com.github.dockerjava.api.async.ResultCallback
import com.github.dockerjava.api.exception.DockerException
import com.github.dockerjava.api.model.Statistics
import kotlin.concurrent.thread

internal abstract class DockerStatsAbstract (private var containerNames: List<String>) {

    abstract val dockerClient: DockerClient

    @Volatile
    private var measuringThread: Thread? = null

    @Volatile
    private var keepMeasuring: Boolean = false

    @Volatile
    private var measurementCount: Int = 0

    private val aggregator = StatsAggregator()

    open fun setContainerNames(replaceNames: List<String>) {
        containerNames = replaceNames
    }

    open fun canConnect(): Boolean {
        return try {
            dockerClient.infoCmd().exec()
            true
        } catch (ex: DockerException) {
            false
        }
    }

    open fun listAllContainerNames(): List<String> {
        return dockerClient.listContainersCmd()
            .withShowAll(true)
            .exec()
            .flatMap { it.names?.toList().orEmpty() }
    }

    /**
     * Call this method to start measuring the stats of the given containers
     * every 5 seconds, in a background thread.
     */
    open fun startMeasuringContainers() {
        if (keepMeasuring) {
            return
        }
        aggregator.reset()
        measurementCount = 0
        keepMeasuring = true

        measuringThread = thread(start = true) {
            while (keepMeasuring) {
                try {
                    val containerStatsList = containerNames.mapNotNull { name ->
                        try {
                            val stats = fetchSingleStatsSnapshot(name)
                            stats
                        } catch (e: Exception) {
                            //ToDo
                            null
                        }
                    }
                    aggregator.update(containerStatsList)
                    measurementCount++
                } catch (e: Exception) {
                    // ToDo
                }
                Thread.sleep(5000)
            }
        }
    }

    /**
     * Call this to stop measuring and get the aggregated result.
     * This will also join the measurement thread.
     * Ensures at least two measurements are taken before stopping.
     */
    open fun stopMeasuringAndGetResult(): ResultObject {
        // If we haven't taken at least 2 measurements, wait for one more
        if (measurementCount < 2) {
            // Wait for at least 2 measurements to be completed
            while (measurementCount < 2 && keepMeasuring) {
                Thread.sleep(100) // Short sleep to avoid busy waiting
            }
        }
        
        keepMeasuring = false
        measuringThread?.join()
        return aggregator.toResultObject()
    }

    /**
     * Fetch *one* Stats snapshot for the given container, non-streaming style.
     * Docker Java is streaming-based, so we create a callback that
     * closes itself after receiving one update, then we `awaitCompletion()`.
     */
    private fun fetchSingleStatsSnapshot(containerIdOrName: String): Statistics? {
        var result: Statistics? = null
        val callback = dockerClient
            .statsCmd(containerIdOrName)
            .withNoStream(true)
            .exec(object : ResultCallback.Adapter<Statistics>() {
                override fun onNext(stats: Statistics) {
                    result = stats
                    close()
                }
            })
        callback.awaitCompletion()
        return result
    }

    class StatsAggregator {
        // CPU usage percentage tracking
        private var cpuPercentMax: Double = 0.0
        private var cpuPercentSum: Double = 0.0
        private var cpuPercentCount: Long = 0

        // We store the "previous" total container usage and system usage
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

            // Also sum memory and net usage across containers
            var totalMem: Long = 0
            var totalRx: Long = 0
            var totalTx: Long = 0

            for (stats in containerStatsList) {
                val cpuUsed = stats.cpuStats?.cpuUsage?.totalUsage ?: 0
                totalCpu += cpuUsed

                // System usage should be the same for all containers on the same host,
                // so we just grab from the first container with a valid systemCpuUsage.
                val sys = stats.cpuStats?.systemCpuUsage
                if (sys != null && systemUsage == null) {
                    systemUsage = sys
                }

                val memUsed = stats.memoryStats?.usage ?: 0
                totalMem += memUsed

                val networks = stats.networks
                if (networks != null) {
                    for (netStats in networks.values) {
                        totalRx += netStats.rxBytes!!
                        totalTx += netStats.txBytes!!
                    }
                }
            }

            // -----------------------------------------------
            // 1) CPU Usage Percentage
            // -----------------------------------------------
            if (systemUsage != null) {
                // If previous is null, skip the first measurement
                if (prevTotalUsage != null && prevSystemUsage != null) {
                    val cpuDelta = totalCpu - prevTotalUsage!!
                    val systemDelta = systemUsage - prevSystemUsage!!

                    val cpuPercent = if (cpuDelta > 0 && systemDelta > 0) {
                        (cpuDelta.toDouble() / systemDelta.toDouble()) * 100.0
                    } else 0.0

                    // Update aggregator
                    if (cpuPercent > cpuPercentMax) cpuPercentMax = cpuPercent
                    cpuPercentSum += cpuPercent
                    cpuPercentCount++
                }

                // Update prev usage for next time
                prevTotalUsage = totalCpu
                prevSystemUsage = systemUsage
            }

            // -----------------------------------------------
            // 2) Memory
            // -----------------------------------------------
            if (totalMem > memMax) memMax = totalMem
            memSum += totalMem
            memCount++

            // -----------------------------------------------
            // 3) Network
            // -----------------------------------------------
            if (rxStart == null || txStart == null) {
                rxStart = totalRx
                txStart = totalTx
            }
            rxEnd = totalRx
            txEnd = totalTx
        }

        fun toResultObject(): ResultObject {
            // CPU average
            val cpuAvg = if (cpuPercentCount > 0) cpuPercentSum / cpuPercentCount else 0.0

            // Memory average
            val memAverage = if (memCount > 0) memSum / memCount else 0

            // Net totals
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

data class ResultObject(
    val cpuMax: Long,
    val cpuAvg: Long,
    val memMax: Long,
    val memAvg: Long,
    val recIo: Long,
    val sentIo: Long
)