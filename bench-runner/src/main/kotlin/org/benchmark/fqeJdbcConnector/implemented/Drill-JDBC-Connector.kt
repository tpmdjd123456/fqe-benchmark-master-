package org.benchmark.fqeJdbcConnector.implemented

import org.benchmark.fqeJdbcConnector.`FQE-JDBC-Connector`
import java.sql.Connection
import java.sql.DriverManager
import java.sql.SQLException
import java.sql.Timestamp
import java.util.*
import java.util.logging.Logger

internal class `Drill-JDBC-Connector` : `FQE-JDBC-Connector` {

    val logger: Logger = Logger.getLogger(this::class.java.name)

    override val name: String = "Apache Drill"

    private var connection: Connection? = null
    override fun setUpConnection(url: String, username: String?, password: String?): Boolean {
        val urlString = if (url.startsWith("jdbc:drill:drillbit=")) url else "jdbc:drill:drillbit=$url"

        val prop2 = Properties()
        prop2.setProperty("user", username?:"")
        prop2.setProperty("password", password?:"")

        try {
            connection =
                if (username == null || password == null)
                    DriverManager.getConnection(urlString)
                else
                    DriverManager.getConnection(urlString, prop2)
            return true
        } catch (_: SQLException) {return false}
    }

    override fun closeConnection() {
        connection?.close()
    }

    override fun getQueryPlan(query: String): String {
        //ToDo: Implement getting query plan
        var plan = ""
        connection?.prepareStatement("EXPLAIN (TYPE DISTRIBUTED, FORMAT JSON) $query")?.use { stmt ->
            val rs = stmt.executeQuery()

            // Process the explain query result and convert to JSON
            val resultJsonArray = mutableListOf<Map<String, Any>>()
            val metaData = rs.metaData
            while (rs.next()) {
                val rowJson = mutableMapOf<String, Any>()
                for (i in 1..metaData.columnCount) {
                    rowJson[metaData.getColumnName(i)] = rs.getObject(i)
                }
                resultJsonArray.add(rowJson)
            }
            // Print JSON string
            plan = resultJsonArray.toString()

        }
        return plan;
    }

    @Suppress("all")
    override fun executeQuery(query: String, consoleOutputHandler: ((String) -> Unit)?): Pair<Timestamp, Timestamp> {
        val maxAttempts = 5
        val delayMillis = 30_000L
        var lastException: Exception? = null

        for (attempt in 1..maxAttempts) {
            try {
                val statement = connection?.createStatement()
                val start = Timestamp(System.currentTimeMillis())
                val result = statement?.executeQuery(query)!!
                val metaData = result.metaData
                val columnCount = metaData.columnCount
                
                // Capture console output as string
                val consoleOutput = StringBuilder()
                
                // Add column headers
                for (i in 1..columnCount) {
                    consoleOutput.append("${metaData.getColumnName(i)}\t")
                }
                consoleOutput.appendLine()
                
                // Add first 5 rows of data
                var i = 0
                while (result.next() && i++ < 5) {
                    for (l in 1..columnCount) {
                        consoleOutput.append("${result.getString(l)}\t")
                    }
                    consoleOutput.appendLine()
                }
                
                // Pass the captured output to the handler function
                consoleOutputHandler?.invoke(consoleOutput.toString())
                val end = Timestamp(System.currentTimeMillis())
                return Pair(start, end)
            } catch (e: Exception) {
                if (shouldRetry(e)) {
                    lastException = e
                    logger.warning("Attempt $attempt/$maxAttempts failed: ${e.message}")
                    if (attempt < maxAttempts) {
                        logger.warning("Retrying in 30 seconds...")
                        Thread.sleep(delayMillis)
                        continue
                    }
                }
                // Otherwise throw immediately
                throw e
            }
        }
        logger.severe("All $maxAttempts attempts failed.")
        lastException?.printStackTrace()
        throw lastException ?: RuntimeException("Query execution failed for unknown reasons.")

    }

    private fun shouldRetry(e: Throwable): Boolean {
        // Check the exception and its causes for SQLException with connection error
        var current: Throwable? = e
        while (current != null) {
            if (current is SQLException) {
                val msg = current.message ?: ""
                if (msg.contains("The connection attempt failed", ignoreCase = true) ||
                    msg.contains("No route to host", ignoreCase = true)) {
                    return true
                }
            }
            current = current.cause
        }
        return false
    }
}