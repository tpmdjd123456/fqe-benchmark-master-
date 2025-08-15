package org.benchmark.fqeJdbcConnector

import java.sql.Timestamp

internal interface `FQE-JDBC-Connector` {
    val name: String

    /**
     * Set up the connection
     * @param url The link to connect to
     * @param username The username for authentication
     * @param password The password for authentication
     * @return True if the connection was successful, false otherwise
     */
    fun setUpConnection(url: String, username: String?, password: String?): Boolean

    /**
     * Close the connection after benchmark for this fqe is done
     */
    fun closeConnection()

    /**
     * Get the query plan for a query
     * @param query The query to get the plan for
     * @return The query plan as a string
     */
    fun getQueryPlan(query: String): String

    /**
     * Execute a query and return the time it took to execute
     * @param query The query to execute
     * @param consoleOutputHandler Function to handle console output from the query execution
     * @return the time before and after the query was executed
     */
    fun executeQuery(query: String, consoleOutputHandler: ((String) -> Unit)? = null): Pair<Timestamp, Timestamp>

}