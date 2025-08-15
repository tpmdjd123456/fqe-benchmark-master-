package org.backend.services

import org.backend.repository.AvailableFQE
import org.backend.repository.AvailableFQERepository
import org.springframework.stereotype.Service
import jakarta.persistence.EntityNotFoundException

@Service
class AvailableFQEService(private val availableFQERepository: AvailableFQERepository) {

    fun getAllAvailableFQEs(): List<AvailableFQE> = availableFQERepository.findAll()

    fun getAvailableFQEByName(name: String): AvailableFQE {
        return availableFQERepository.findByName(name)
            .orElseThrow { EntityNotFoundException("AvailableFQE with name '$name' not found") }
    }

}
