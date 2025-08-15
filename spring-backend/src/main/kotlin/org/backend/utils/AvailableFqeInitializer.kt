package org.backend.utils

import org.backend.repository.AvailableFQE
import org.backend.repository.AvailableFQERepository
import org.springframework.boot.CommandLineRunner
import org.springframework.stereotype.Component


/**
 * This class is used to initialize the available FQEs in the database.
 * If new FQEs are added to the system, they need to be added here as well.
 */
@Component
class AvailableFqeInitializer (private val availableFQERepository: AvailableFQERepository) : CommandLineRunner{

    override fun run(vararg args: String?) {

        val availableFqes = listOf(
            "Trino",
            "Presto",
            "Dremio",
            "Apache Spark",
        )

        availableFqes.forEach {
            if (availableFQERepository.findByName(it).isEmpty) {
                availableFQERepository.save(AvailableFQE(name = it))
            }
        }
    }
}