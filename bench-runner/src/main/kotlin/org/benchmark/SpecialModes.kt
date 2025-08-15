package org.benchmark

import org.benchmark.dockerStats.DockerStatsAbstract
import org.benchmark.dockerStats.DockerStatsHttp
import org.benchmark.dockerStats.DockerStatsLocal
import org.benchmark.dockerStats.DockerStatsWebServer
import org.benchmark.exceptions.UnknownDockerConnectionMode
import java.nio.file.Files
import java.nio.file.Paths
import java.util.logging.Logger

// ToDo: Save Query Plan in Database!!
fun logQueryPlanToFile(queryPlan: String, filePath: String, f:(Any) -> Any) {
    try {
        Files.write(Paths.get(filePath), queryPlan.toByteArray())
        f("Query Plan logged to file: $filePath")
    } catch (e: Exception) {
        f("Error writing to file: ${e.message}")
    }
}

//ToDo: Needs fixing
fun checkConfiguration(fqeConfig: Config.QueryFqe, f:(Any) -> Any) {
    val logger: Logger = Logger.getLogger("Checking Config")

    logger.info("Loading Configs")

    val fqeConnector = jdbcConnector(fqeConfig.availableFqeName)

    if (fqeConnector.setUpConnection(
            fqeConfig.url,
            fqeConfig.username.ifEmpty { null },
            fqeConfig.password.ifEmpty { null }
        )) {

        logger.info("Connection Success")

        try {
            val queryPlan = fqeConnector.getQueryPlan(fqeConfig.query)

            f("Query Plan: ${queryPlan.length}")
            logger.info("Query Plan: $queryPlan")

        } catch (e: Exception) {
            f("Error retrieving query plan: ${e.message}")
            logger.warning("Error retrieving query plan: ${e.message}")
        }

    } else {
        f("Connection Failure")
        logger.warning("Connection Failure")
    }
}

fun checkFqeConnection(fqeConfig: Config.FqeSetup) : Boolean {
    val logger: Logger = Logger.getLogger("Checking FQE Connection")

    logger.info("Loading Fqe Config")

    val fqeConnector = jdbcConnector(fqeConfig.availableFqeName)
    if (fqeConnector.setUpConnection(fqeConfig.url,
            fqeConfig.username.ifEmpty { null },
            fqeConfig.password.ifEmpty { null },)) {
        logger.info("Connection Success")
        return true
    }
    else {
        logger.warning("Connection Failure")
        return false
    }
}

/**
 * Steps:
 * 1. Receive DockerEngineConfig
 * 2. Use correct DockerStats class
 * 3. Check connection to DockerEngine
 * 4. List all container names and send them back to the main process via LogProtocol
 */
fun listContainerNames(dockerEngineConfig: Config.DockerConnection): List<String>? {
    val logger: Logger = Logger.getLogger("List Container Names")

    val dockerStats: DockerStatsAbstract = getDockerStats(dockerEngineConfig)

    logger.info("Listing container names")

    if (dockerStats.canConnect()) {
        logger.info("Connection to DockerEngine successful")
        return dockerStats.listAllContainerNames().map { it.drop(1) }
    } else {
        logger.warning("Connection to DockerEngine failed")
        return null
    }
}


fun checkDockerEngineConnection(dockerEngineConfig: Config.DockerConnection) : Boolean {

    val logger: Logger = Logger.getLogger("Checking Docker Engine Connection")

    val dockerStats: DockerStatsAbstract = getDockerStats(dockerEngineConfig)

    logger.info("Checking connection to DockerEngine")

    if (dockerStats.canConnect()) {
        logger.info("Connection to DockerEngine successful")
        return true
    } else {
        logger.info("Connection to DockerEngine failed")
        return false
    }
}

internal fun getDockerStats(dockerEngineConfig: Config.DockerConnection) : DockerStatsAbstract{
    return when (dockerEngineConfig.mode)
    {   //Duplicate
        "localhost" -> DockerStatsLocal(dockerEngineConfig.containerNames)
        "exposedDockerDaemon" -> DockerStatsHttp(dockerEngineConfig.url, dockerEngineConfig.username, dockerEngineConfig.password, dockerEngineConfig.tls, dockerEngineConfig.containerNames)
        "statsServer" -> DockerStatsWebServer(dockerEngineConfig.containerNames, dockerEngineConfig.url)
        else -> throw UnknownDockerConnectionMode("Unknown Mode string Received: ${dockerEngineConfig.mode}")
    }
}