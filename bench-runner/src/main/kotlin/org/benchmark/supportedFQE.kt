package org.benchmark

import org.benchmark.fqeJdbcConnector.`FQE-JDBC-Connector`

import org.benchmark.fqeJdbcConnector.implemented.`Dremio-JDBC-Connector`
import org.benchmark.fqeJdbcConnector.implemented.`Presto-JDBC-Connector`
import org.benchmark.fqeJdbcConnector.implemented.`Spark-JDBC-Connector`
import org.benchmark.fqeJdbcConnector.implemented.`Trino-JDBC-Connector`

/**
 * Add a new FQE-JDBC-Connector in 'when' block. Use the FQE name used in the setup file.
 */
internal fun jdbcConnector(fqe: String): `FQE-JDBC-Connector` {
    return when (fqe) {
        "Presto" -> `Presto-JDBC-Connector`()
        "Dremio" -> `Dremio-JDBC-Connector`()
        "Apache Spark" -> `Spark-JDBC-Connector`()
        "Trino" -> `Trino-JDBC-Connector`()
        else -> throw IllegalArgumentException("FQE not supported")
    }
}
