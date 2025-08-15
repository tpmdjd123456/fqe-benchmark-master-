package org.backend.utils.Parser

import kotlinx.serialization.Serializable

@Serializable
data class Node(
    var keyword: String,
    var description: String = "",
    var children: MutableList<Node> = mutableListOf()
)

enum class Keyword {
    Aggregate, Sort, Scan, Filter, Exchange, Join, Merge, TopN, TakeOrderedAndProject;

    companion object {
        fun toULQP(input: String): String {
            return when {
                input.contains("TopN", ignoreCase = true) -> "Count"
                input.contains("TakeOrderedAndProject", ignoreCase = true) -> "OrderBy"
                else -> input
            }
        }
    }
}

object QueryPlanParser {

    fun containsSymbols(line: String): Boolean {
        return line.contains("└─") || line.contains("├─") || line.contains("+-") || line.contains("- ") || line.contains(":-")
    }

    fun cleanQueryPlan(rawPlan: String): List<String> {
        return rawPlan
            .removePrefix("[[{")
            .removeSuffix("}]]")
            .split("\n")
            .map { it.replace("\r", "") }
            .filter { it.isNotEmpty() }
            .filter { line -> Keyword.entries.any { keyword -> line.contains(keyword.name, ignoreCase = true) && containsSymbols(line) } }
    }

    fun generalizeSymbols(line: String): String {
        return line.replace("+-", "└─")
            .replace("-", "└─")
            .replace(":-", "├─")
            .replace(":", "│")
    }

    fun extractKeyword(line: String): String {
        return Keyword.entries.firstOrNull { keyword ->
            line.contains(keyword.name, ignoreCase = true)
        }?.name ?: "Unknown"
    }

    fun String.substringAfterFirst(vararg delimiters: Char): String {
        val firstIndex = delimiters.map { this.indexOf(it) }
            .filter { it >= 0 }
            .minOrNull() ?: length
        return if (firstIndex < length) this.substring(firstIndex + 1) else ""
    }

    fun parseQueryPlan(plan: List<String>, index: Int = 0, indentLevel: Int = 0): Pair<Node?, Int> {
        if (index >= plan.size) return Pair(null, index)

        var nextIndex = index
        val currentLine = plan[nextIndex]
        val cleanedLine = generalizeSymbols(currentLine).trim().replace(Regex("^[└├─│ ]+"), "").trim()

        val keyword = extractKeyword(cleanedLine)
        val description = cleanedLine.substringAfterFirst('[', '(').trim()

        val currentNode = Node(Keyword.toULQP(keyword), description)
        nextIndex++

        while (nextIndex < plan.size) {
            val nextLine = plan[nextIndex]
            val nextIndent = generalizeSymbols(nextLine).replace("│", " ").indexOfFirst { it != ' ' }

            if (nextIndent <= indentLevel) break

            val (child, newIndex) = parseQueryPlan(plan, nextIndex, nextIndent)
            child?.let { currentNode.children.add(it) }

            nextIndex = newIndex
        }

        return Pair(currentNode, nextIndex)
    }
}
