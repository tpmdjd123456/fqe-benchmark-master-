package org.benchmark

fun getQueryPlanFQE(fqe: Config.QueryFqe) : String {
    if (fqe.availableFqeName.contains(Regex("dremio", RegexOption.IGNORE_CASE))) return ""

    val con         = jdbcConnector(fqe.availableFqeName)
    val queryTransformed = runPythonScriptFromResources("/transform.py", fqe.query, matchFqe(fqe))

    con.setUpConnection(fqe.url, fqe.username.ifBlank { null }, fqe.password.ifBlank { null })

    return con.getQueryPlan(queryTransformed)
}