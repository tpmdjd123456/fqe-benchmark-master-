package org.benchmark

import org.benchmark.exceptions.UnknownDockerConnectionMode
import org.benchmark.dockerStats.*
import org.benchmark.dockerStats.DockerStatsAbstract
import org.benchmark.dockerStats.DockerStatsHttp
import org.benchmark.dockerStats.DockerStatsLocal
import org.benchmark.dockerStats.DockerStatsWebServer

internal class StatsCollector (private val fqe: Config.FqeSetup){

    private lateinit var d1: List<DockerStatsAbstract>

    fun start(){
        d1 = fqe.dockerConnection.map {
            when (it.mode) {
                "LOCALHOST" -> DockerStatsLocal(it.containerNames)
                "EXPOSED_DOCKER_DAEMON" -> DockerStatsHttp(it.url, it.username, it.password, it.tls, it.containerNames)
                "STATS_SERVER" -> DockerStatsWebServer(it.containerNames, it.url)
                else -> throw UnknownDockerConnectionMode("Unknown Mode string Received: ${it.mode}")
            }
        }

        d1.forEach { it.startMeasuringContainers() }
    }

    fun stop(): List<ResultObject> {
        return d1.map { it.stopMeasuringAndGetResult() }
    }

    //ToDo: Find out why we do this
    fun parseStats(stats: List<ResultObject>): ResultObject {
        return ResultObject(
            cpuMax = stats.sumOf { it.cpuMax },
            cpuAvg = stats.sumOf { it.cpuAvg },
            memMax = stats.sumOf { it.memMax },
            memAvg = stats.sumOf { it.memAvg },
            recIo = stats.sumOf { it.recIo },
            sentIo = stats.sumOf { it.sentIo }
        )
    }

}