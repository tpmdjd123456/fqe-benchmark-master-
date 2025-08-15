package org.backend.controller

import jakarta.persistence.EntityNotFoundException
import org.backend.repository.AvailableFQE
import org.backend.services.AvailableFQEService
import org.backend.utils.logger
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/availablefqe")
class AvailableFQEController(private val availableFQEService: AvailableFQEService) {

    private val logger = logger<AvailableFQEController>()

    @GetMapping("/get/all")
    fun getAllAvailableFQEs(): ResponseEntity<List<AvailableFQE>> {
        logger.info("Getting all available FQEs")
        return ResponseEntity.ok(availableFQEService.getAllAvailableFQEs())
    }

    //ToDo: Can be removed. Has no purpose
    @GetMapping("/get/{name}")
    fun getAvailableFQEByName(@PathVariable name: String): ResponseEntity<AvailableFQE> {
        return try {
            logger.info("Getting AvailableFQE with name: $name")
            ResponseEntity.ok(availableFQEService.getAvailableFQEByName(name))
        } catch (e: EntityNotFoundException) {
            logger.error(e.message)
            ResponseEntity.notFound().build()
        }
    }

}
