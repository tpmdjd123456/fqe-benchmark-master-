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

internal class `Dremio-JDBC-Connector` : `FQE-JDBC-Connector` {

    val logger: Logger = Logger.getLogger(this::class.java.name)

    override val name: String = "Dremio"

    private var connection: Connection? = null
    private var queryPlan: String = "Not Supported by Dremio (Or rather not supported by Arrow Flight)"

    override fun setUpConnection(url: String, username: String?, password: String?): Boolean {
        var urlString = if (url.startsWith("jdbc:arrow-flight-sql://")) url else "jdbc:arrow-flight-sql://$url"
        urlString = urlString.plus("/?useEncryption=0")

        val prop1 = Properties()
        prop1.setProperty("user", "test")
        prop1.setProperty("ssl", "false")

        val prop2 = Properties()
        prop2.setProperty("user", username?:"")
        prop2.setProperty("password", password?:"")
        prop2.setProperty("ssl", "false")

        try {
            connection = DriverManager.getConnection(urlString, prop2)
            if (connection == null) logger.severe("Connection is null")
            if (connection?.isValid(5)!!) logger.info("Connection is valid")
            return !(connection == null || !connection?.isValid(5)!!)
        } catch (e: Exception) {
            logger.severe("Failed to set up jdbc connection")
            logger.severe(e.message!!)
            return false
        }
    }

    //Arrow flight throws an exception when trying to close the connection (memory leak)
    override fun closeConnection() {
        //connection?.close()
    }

    override fun getQueryPlan(query: String): String {
        //Not supported by Dremio
        return queryPlan
    }

    @Suppress("all")
    override fun executeQuery(query: String, consoleOutputHandler: ((String) -> Unit)?): Pair<Timestamp, Timestamp> =
        runBlocking { executeQuerySuspending(query, consoleOutputHandler) }


    private fun shouldRetry(e: Throwable): Boolean {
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
        consoleOutputHandler: ((String) -> Unit)? = null,
        maxAttempts: Int = 5,
        delayMillis: Long = 30_000L,
    ): Pair<Timestamp, Timestamp> = withContext(Dispatchers.IO) {
        // Split by semicolon and filter out empty statements
        val statements = query.split(";")
            .map { it.trim() }
            .filter { it.isNotBlank() }

        // If no valid statements, throw exception
        if (statements.isEmpty()) {
            throw IllegalArgumentException("No valid SQL statements found in query")
        }

        // If only one statement, use the original logic
        if (statements.size == 1) {
            return@withContext executeSingleStatement(statements[0], consoleOutputHandler, maxAttempts, delayMillis)
        }

        // Multiple statements: track first start and last end
        var firstStart: Timestamp? = null
        var lastEnd: Timestamp? = null

        for ((index, statement) in statements.withIndex()) {
            logger.info("Executing statement ${index + 1} of ${statements.size}")

            val (start, end) = executeSingleStatement(statement, consoleOutputHandler, maxAttempts, delayMillis)

            // Record first start time
            if (firstStart == null) {
                firstStart = start
            }

            // Always update last end time
            lastEnd = end

            // Log individual statement timing
            val duration = end.time - start.time
            logger.info("Statement ${index + 1} completed in ${duration}ms")
        }

        // Return overall time span (first start to last end)
        return@withContext (firstStart!! to lastEnd!!)
    }

    private suspend fun executeSingleStatement(
        statement: String,
        consoleOutputHandler: ((String) -> Unit)?,
        maxAttempts: Int,
        delayMillis: Long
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

                                // Capture console output in StringBuilder
                                val consoleOutput = StringBuilder()
                                
                                // Add column headers
                                for (i in 1..cols) consoleOutput.append("${meta.getColumnName(i)}\t")
                                consoleOutput.append("\n")

                                // Add up to 5 rows
                                var row = 0
                                while (rs.next() && row++ < 5) {
                                    for (c in 1..cols) consoleOutput.append("${rs.getString(c)}\t")
                                    consoleOutput.append("\n")
                                }
                                
                                // Pass output to handler instead of printing to console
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
