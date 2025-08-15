package org.backend.utils.Parser

object SparkQueryParser {

    fun transformQuery(query: String): String {
        var transformedQuery = query.replace(Regex("\\s+"), " ").replace(";", "").trim()

        val tables = Regex("""[a-zA-Z]+\.[a-zA-Z]+""").findAll(transformedQuery).map { it.value }.toList()

        for (table in tables) {
            transformedQuery = transformedQuery.replaceFirst(table, transformTableName(table))
        }

        return transformedQuery
    }

    private fun transformTableName(table: String): String {
        val parts = table.split(".")
        if (parts.size != 2) throw IllegalArgumentException("Invalid table format: $table")

        val (containerName, tableName) = parts

        return when (containerName) {
            "postgres" -> "postgres.$tableName"
            "mariadb" -> "mariadb.$tableName"
            "mysql" -> "mysql.$tableName"
            else -> throw IllegalArgumentException("Unsupported DBMS: $containerName")
        }
    }
}
