package org.backend.controller

import org.backend.services.FqeService
import org.backend.services.*
import org.backend.utils.logger
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.io.File

@RestController
@RequestMapping("/dataloader")
class DataLoaderController(
    //private val benchmarkConfigurationService: BenchmarkConfigurationService,
    private val benchmarkService: BenchmarkService,
    private val queryService: QueryService,
    //private val querySetService: QuerySetService,
    private val dockerContainerService: DockerContainerService,
    private val dockerEngineService: DockerEngineService,
    private val fqeSetupService: FqeService,
    private val resultService: ResultService
){
    private val logger = logger<DataLoaderController>()

    @PostMapping("/load")
    fun loadData(): ResponseEntity<String> {
        try {
            logger.info("Loading Data")
            //benchmarkService.loadCsvAndInsertData("./dataLoader/benchmark.csv")
            //queryService.loadCsvAndInsertData("./dataLoader/queries.csv")
            //querySetService.loadCsvAndInsertData("./dataLoader/querySet.csv")
            dockerContainerService.loadCsvAndInsertData("./dataLoader/dockerContainer.csv")
            //dockerEngineService.loadCsvAndInsertData("./dataLoader/dockerEngine.csv")
            //fqeSetupService.loadCsvAndInsertData("./dataLoader/fqe_setup.csv")
            //benchmarkConfigurationService.loadCsvAndInsertData("./dataLoader/benchmark_configuration.csv")
            resultService.loadCsvAndInsertData("./dataLoader/results.csv")
            return ResponseEntity.ok("Data loaded successfully!")
        } catch (e: Exception) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("Error: ${e.message}\nCurrent Path: ${File("").absolutePath}")
        }
    }
}