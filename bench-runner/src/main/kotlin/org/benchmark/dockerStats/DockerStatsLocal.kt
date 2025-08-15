package org.benchmark.dockerStats

import com.github.dockerjava.api.DockerClient
import com.github.dockerjava.core.DefaultDockerClientConfig
import com.github.dockerjava.core.DockerClientImpl
import com.github.dockerjava.httpclient5.ApacheDockerHttpClient

internal class DockerStatsLocal(containerNames: List<String>): DockerStatsAbstract(containerNames) {

    private val config: DefaultDockerClientConfig = DefaultDockerClientConfig
        .createDefaultConfigBuilder()
        .build()

    private val dockerHttpClient = ApacheDockerHttpClient.Builder()
        .dockerHost(config.dockerHost)
        .build()

    override val dockerClient: DockerClient = DockerClientImpl
        .getInstance(config, dockerHttpClient)

}


