package org.benchmark.fqeJdbcConnector.implemented

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.benchmark.fqeJdbcConnector.`FQE-JDBC-Connector`
import java.sql.Connection
import java.sql.DriverManager
import java.sql.SQLException
import java.sql.Timestamp
import java.util.*
import java.util.logging.Logger
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

internal class `Trino-JDBC-Connector`() : `FQE-JDBC-Connector` {

    val logger: Logger = Logger.getLogger(this::class.java.name)

    private var connection: Connection? = null

    override val name: String = "Trino"

    override fun setUpConnection(url: String, username: String?, password: String?): Boolean {


        Class.forName("io.trino.jdbc.TrinoDriver")  //Not necessary for newer versions of JDBC (4.0+), keeping it for compatibility
        val urlString = if (url.startsWith("jdbc:trino://")) url else "jdbc:trino://$url"

        val prop1 = Properties()
        prop1.setProperty("user", "test")
        //prop1.setProperty("validateConnection", "true")


        val prop2 = Properties()
        prop2.setProperty("user", username?:"")
        prop2.setProperty("password", password?:"")
        //prop2.setProperty("validateConnection", "true")


        try {
            connection =
                if (username == null || password == null)
                    DriverManager.getConnection(urlString, prop1)
                else
                    DriverManager.getConnection(urlString, prop2)
            connection?.createStatement().use { stmt ->
                stmt?.executeQuery("SELECT 1").use { rs ->
                    return rs?.next()!!
                }
            }
        } catch (_: SQLException) {return false}
    }

    override fun closeConnection() {
        connection?.close()
    }

    override fun getQueryPlan(query: String): String {
        //ToDo: Implement getting query plan
        var plan = ""
        connection?.prepareStatement("EXPLAIN (TYPE LOGICAL, FORMAT TEXT) $query")?.use { stmt ->
            val rs = stmt.executeQuery()

            val resultJsonArray = mutableListOf<Map<String, Any>>()
            val metaData = rs.metaData
            while (rs.next()) {
                val rowJson = mutableMapOf<String, Any>()
                for (i in 1..metaData.columnCount) {
                    rowJson[metaData.getColumnName(i)] = rs.getObject(i)
                }
                resultJsonArray.add(rowJson)
            }
            plan = resultJsonArray.toString()

        }
        return plan
    }

    @Suppress("all")
    override fun executeQuery(query: String, consoleOutputHandler: ((String) -> Unit)?): Pair<Timestamp, Timestamp> =
        runBlocking { executeQuerySuspending(query, consoleOutputHandler = consoleOutputHandler) }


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

    suspend fun executeQuerySuspending(
        query: String,
        maxAttempts: Int = 5,
        delayMillis: Long = 30_000L,
        consoleOutputHandler: ((String) -> Unit)? = null,
    ): Pair<Timestamp, Timestamp> = withContext(Dispatchers.IO) {
        val statements = query.split(";")
            .map { it.trim() }
            .filter { it.isNotBlank() }

        if (statements.isEmpty()) {
            throw IllegalArgumentException("No valid SQL statements found in query")
        }

        if (statements.size == 1) {
            return@withContext executeSingleStatement(statements[0], maxAttempts, delayMillis, consoleOutputHandler)
        }

        var firstStart: Timestamp? = null
        var lastEnd: Timestamp? = null

        for ((index, statement) in statements.withIndex()) {
            logger.info("Executing statement ${index + 1} of ${statements.size}")

            val (start, end) = executeSingleStatement(statement, maxAttempts, delayMillis, consoleOutputHandler)

            if (firstStart == null) {
                firstStart = start
            }

            lastEnd = end

            val duration = end.time - start.time
            logger.info("Statement ${index + 1} completed in ${duration}ms")
        }

        return@withContext (firstStart!! to lastEnd!!)
    }

    private suspend fun executeSingleStatement(
        statement: String,
        maxAttempts: Int,
        delayMillis: Long,
        consoleOutputHandler: ((String) -> Unit)? = null
    ): Pair<Timestamp, Timestamp> = withContext(Dispatchers.IO) {
        var lastException: Exception? = null

        for (attempt in 1..maxAttempts) {
            try {
                return@withContext suspendCancellableCoroutine<Pair<Timestamp, Timestamp>> { cont ->
                    val stmt = connection!!.createStatement()
                    cont.invokeOnCancellation {
                        try { stmt.cancel() } catch (_: SQLException) {}
                        try { stmt.close() } catch (_: SQLException) {}
                    }

                    try {
                        val start = Timestamp(System.currentTimeMillis())
                        val result = stmt.executeQuery(statement)

                        result.use { rs ->
                            stmt.use {
                                val meta = rs.metaData
                                val cols = meta.columnCount
                                
                                // Capture console output as string
                                val consoleOutput = StringBuilder()
                                
                                // Add column headers
                                for (i in 1..cols) {
                                    consoleOutput.append("${meta.getColumnName(i)}\t")
                                }
                                consoleOutput.appendLine()

                                // Add first 5 rows of data
                                var row = 0
                                while (rs.next() && row++ < 5) {
                                    for (c in 1..cols) {
                                        consoleOutput.append("${rs.getString(c)}\t")
                                    }
                                    consoleOutput.appendLine()
                                }
                                
                                // Pass the captured output to the handler function
                                consoleOutputHandler?.invoke(consoleOutput.toString())
                            }
                        }

                        val end = Timestamp(System.currentTimeMillis())
                        cont.resume(start to end)
                    } catch (ex: Exception) {
                        try { stmt.close() } catch (_: SQLException) {}
                        cont.resumeWithException(ex)
                    }
                }
            } catch (e: Exception) {
                lastException = e
                if (shouldRetry(e) && attempt < maxAttempts) {
                    logger.warning("Attempt $attempt/$maxAttempts failed: ${e.message}")
                    logger.warning("Retrying in ${delayMillis / 1000} seconds...")
                    delay(delayMillis)
                    continue
                }
                throw e
            }
        }

        logger.severe("All $maxAttempts attempts failed.")
        lastException?.printStackTrace()
        throw lastException ?: RuntimeException("Query execution failed for unknown reasons.")
    }

}

