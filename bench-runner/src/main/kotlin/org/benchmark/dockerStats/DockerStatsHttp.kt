package org.benchmark.dockerStats

import com.github.dockerjava.api.DockerClient
import com.github.dockerjava.core.DefaultDockerClientConfig
import com.github.dockerjava.core.DockerClientImpl
import com.github.dockerjava.httpclient5.ApacheDockerHttpClient
import org.apache.hc.client5.http.auth.AuthScope
import org.apache.hc.client5.http.auth.UsernamePasswordCredentials
import org.apache.hc.client5.http.impl.auth.BasicCredentialsProvider
import org.apache.hc.client5.http.impl.async.CloseableHttpAsyncClient
import org.apache.hc.client5.http.impl.async.HttpAsyncClients
import org.apache.hc.client5.http.impl.nio.PoolingAsyncClientConnectionManagerBuilder
import org.apache.hc.client5.http.ssl.ClientTlsStrategyBuilder
import org.apache.hc.core5.http.nio.ssl.TlsStrategy
import java.net.URI
import java.time.Duration
import javax.net.ssl.SSLContext

/*
 * This Class is used for docker engines that are accessed with tcp
 * behind a http web server (like nginx) with a username and password
 * as basic authentication and optionally (but recommended!) tls support
 */
internal class DockerStatsHttp(
    host: String,
    val username: String,
    val password: String,
    tls: Boolean,
    containerNames: List<String>
): DockerStatsAbstract(containerNames) {
    private val sslContext: SSLContext? = if (tls) SSLContext.getDefault() else null

    private val credentialsProvider = BasicCredentialsProvider().apply {
        setCredentials(
            AuthScope(null, -1),
            UsernamePasswordCredentials(username, password.toCharArray())
        )
    }

    private val tlsStrategy: TlsStrategy? = if (tls) {
        ClientTlsStrategyBuilder.create()
            .setSslContext(sslContext)
            .build()
    } else null

    private val connectionManager = PoolingAsyncClientConnectionManagerBuilder.create().apply {
        if (tlsStrategy != null) {
            setTlsStrategy(tlsStrategy)
        }
    }.build()

    private val closeableHttpClient: CloseableHttpAsyncClient =
        HttpAsyncClients.custom()
            .setConnectionManager(connectionManager)
            .setDefaultCredentialsProvider(credentialsProvider)
            .build()

    private val dockerHttpClient = ApacheDockerHttpClient.Builder()
        .dockerHost(URI(host))
        .apply {
            sslContext?.let { ssl ->
                sslConfig { ssl }
            }
        }
        .maxConnections(50)
        .connectionTimeout(Duration.ofSeconds(30))
        .responseTimeout(Duration.ofSeconds(45))
        .apply { closeableHttpClient }
        .build()

    private val config = DefaultDockerClientConfig
        .createDefaultConfigBuilder()
        .withDockerHost(host)
        .build()

    override val dockerClient: DockerClient = DockerClientImpl.getInstance(config, dockerHttpClient)

    init {
        closeableHttpClient.start()
    }

}
