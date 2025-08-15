package org.backend.services

import com.opencsv.CSVReader
import org.springframework.stereotype.Service
import jakarta.persistence.EntityNotFoundException
import org.backend.repository.DockerContainer
import org.backend.repository.DockerContainerRepository
import org.backend.repository.Fqe
import org.springframework.transaction.annotation.Transactional
import java.io.File
import java.io.FileNotFoundException
import java.io.FileReader

@Service
class DockerContainerService(
    private val dockerContainerRepository: DockerContainerRepository,
) {
    @Transactional(readOnly = true)
    fun getAllDockerContainers(): List<DockerContainer> {
        return dockerContainerRepository.findAll()
    }

    @Transactional(readOnly = true)
    fun getByName(containerName: String): DockerContainer {
        return dockerContainerRepository.findById(containerName).orElseThrow {
            EntityNotFoundException("DockerContainer with name '$containerName' not found")
        }
    }

    @Transactional
    fun create(containerName: String): DockerContainer {
        val newContainer = DockerContainer(containerName = containerName)
        return dockerContainerRepository.save(newContainer)
    }

    @Transactional
    fun update(containerName: String, newName: String): DockerContainer {
        val container = dockerContainerRepository.findById(containerName)
            .orElseThrow { EntityNotFoundException("DockerContainer with name '$containerName' not found") }

        if (dockerContainerRepository.existsById(newName)) {
            throw IllegalArgumentException("DockerContainer with name '$newName' already exists")
        }

        val updatedContainer = container.copy(containerName = newName)
        dockerContainerRepository.deleteById(containerName) // Remove the old record
        return dockerContainerRepository.save(updatedContainer) // Save the updated record
    }

    @Transactional
    fun delete(containerName: String) {
        if (!dockerContainerRepository.existsById(containerName)) {
            throw IllegalArgumentException("DockerContainer with name '$containerName' does not exist")
        }
        dockerContainerRepository.deleteById(containerName)
    }

    fun loadCsvAndInsertData(filePath: String) {
        val file = File(filePath)

        if (!file.exists()) {
            throw FileNotFoundException("File at $filePath not found!")
        }

        CSVReader(FileReader(file)).use { reader ->
            reader.forEachIndexed { index, line ->

                if (index == 0) return@forEachIndexed

                if (line.size == 1) {
                    val containerName = line[0]

                    val dockerContainer = DockerContainer(
                        containerName = containerName
                    )
                    dockerContainerRepository.save(dockerContainer)
                }
                else{
                    println("Invalid line: $line")
                }
            }
        }
    }

}