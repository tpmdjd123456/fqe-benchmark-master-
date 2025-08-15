package org.backend.services

import jakarta.persistence.EntityNotFoundException
import org.backend.controller.DockerEngineController.DockerEngineDTO
import org.backend.repository.ConnectionMode
import org.backend.repository.DockerEngine
import org.backend.repository.DockerEngineRepository
import org.backend.repository.FqeRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.Locale.getDefault

@Service
class DockerEngineService (
    private val fqeRepository: FqeRepository,
    private val dockerEngineRepository: DockerEngineRepository
) {
    
    fun getAllDockerEngines(): List<DockerEngineDTO> {
        return dockerEngineRepository.findAll().map { toDTO(it) }
    }
    
    fun getDockerEngineById(id: Int): DockerEngineDTO {
        val dockerEngine = dockerEngineRepository.findById(id)
            .orElseThrow { EntityNotFoundException("Docker Engine with Id: $id not found") }
        return toDTO(dockerEngine)
    }
    
    fun getDockerEnginesByFqeId(fqeId: Int): List<DockerEngineDTO> {
        // First verify that the FQE exists
        fqeRepository.findById(fqeId)
            .orElseThrow { EntityNotFoundException("FQE with Id: $fqeId not found") }
        
        // Then find Docker Engines by FQE ID using repository method
        val dockerEngines = dockerEngineRepository.findByFqe_Id(fqeId)
        return dockerEngines.map { toDTO(it) }
    }
    
    private fun toDTO(dockerEngine: DockerEngine): DockerEngineDTO {
        return DockerEngineDTO(
            id = dockerEngine.id,
            nodeName = dockerEngine.nodeName,
            mode = dockerEngine.mode.name,
            username = dockerEngine.username,
            password = dockerEngine.password,
            url = dockerEngine.url,
            tls = dockerEngine.tls,
            containerNames = dockerEngine.containerNames
        )
    }
    @Transactional
    fun create(fqeId: Int,
               nodeName: String,
               connectionMode: String,
               username: String,
               password: String,
               url: String,
               tls: Boolean,
               containerNames: List<String>) {
        val fqe = fqeRepository.findById(fqeId).orElseThrow { EntityNotFoundException("Fqe with Id: $fqeId not found") }
        val dockerEngine = DockerEngine(
            nodeName = nodeName,
            mode = toEnumValue(connectionMode),
            username = username,
            password = password,
            url = url,
            tls = tls,
            containerNames = containerNames as MutableList<String>
        )
        dockerEngine.fqe = fqe
        dockerEngineRepository.save(dockerEngine)
    }

    @Transactional
    fun update(
        id: Int,
        nodeName: String,
        connectionMode: String,
        username: String,
        password: String,
        url: String,
        tls: Boolean,
        containerNames: List<String>
    ): DockerEngineDTO {
        val dockerEngine = dockerEngineRepository.findById(id).orElseThrow { EntityNotFoundException("Docker Engine with Id: $id not found") }
        dockerEngine.let {
            it.nodeName = nodeName
            it.mode = toEnumValue(connectionMode)
            it.username = username
            it.password = password
            it.url = url
            it.tls = tls
            it.containerNames = containerNames as MutableList<String>
        }
        val saved = dockerEngineRepository.save(dockerEngine)
        return toDTO(saved)
    }

    @Transactional
    fun delete(id: Int) {
        val dockerEngine = dockerEngineRepository.findById(id).orElseThrow { EntityNotFoundException("Docker Engine with Id: $id not found") }
        dockerEngineRepository.delete(dockerEngine)
    }


    @Transactional
    fun syncFqeDockerEngineRelationships() {
        val allFqes = fqeRepository.findAll()
        
        allFqes.forEach { fqe ->
            // Get all Docker Engines for this FQE from the database
            val dockerEnginesForFqe = dockerEngineRepository.findByFqe_Id(fqe.id)
            
            // Clear and repopulate the collection
            fqe.dockerEngines.clear()
            fqe.dockerEngines.addAll(dockerEnginesForFqe)
            
            fqeRepository.save(fqe)
        }
    }

    fun toEnumValue(enumString: String): ConnectionMode{
        val normalized = enumString.uppercase(getDefault())
            .replace("-", "_")
            .replace(" ", "_")
            .replace(Regex("[^A-Z0-9_]"), "")
        return ConnectionMode.valueOf(normalized)
    }
}