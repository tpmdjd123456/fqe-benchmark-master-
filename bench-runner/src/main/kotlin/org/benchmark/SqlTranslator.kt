package org.benchmark

import java.io.File
import java.io.InputStream
import java.nio.file.Files

fun extractResourceToTempFile(resourcePath: String, extension: String = ".py"): File {
    val inputStream: InputStream = object {}.javaClass.getResourceAsStream(resourcePath)
        ?: throw IllegalArgumentException("Resource not found: $resourcePath")
    val tempFile = Files.createTempFile("script_", extension).toFile()
    tempFile.deleteOnExit()
    inputStream.use { input ->
        tempFile.outputStream().use { output ->
            input.copyTo(output)
        }
    }
    return tempFile
}

fun writeStringToTempFile(content: String): File {
    val tempFile = Files.createTempFile("input_", ".txt").toFile()
    tempFile.deleteOnExit()
    tempFile.writeText(content)
    return tempFile
}

fun runPythonScriptFromResources(
    resourcePath: String,
    stringContent: String,
    argString: String
): String {
    val pythonScript = extractResourceToTempFile(resourcePath)
    val inputFile = writeStringToTempFile(stringContent)

    val processBuilder = ProcessBuilder("python3", pythonScript.absolutePath, inputFile.absolutePath, argString)
    processBuilder.redirectErrorStream(true)

    val process = processBuilder.start()
    val output = process.inputStream.bufferedReader().readText()
    val exitCode = process.waitFor()

    if (exitCode != 0) {
        throw RuntimeException("Python script exited with code $exitCode:\n$output")
    }

    return output.trim()
}

fun matchFqe(fqe: FqeName): String {
    return when (fqe.availableFqeName) {
        "Dremio" -> "dremio"
        "Apache Spark" -> "hive"
        "Trino" -> "trino"
        "Presto" -> "presto"
        else -> throw IllegalArgumentException("Unknown FQE name: ${fqe.availableFqeName}")
    }
}
