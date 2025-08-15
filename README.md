### Important Notes

This benchmark is currently transformed to be wrapped around the backend framework Spring Boot and is soon not usable as a standalone application. To go back, use the Commit `b99dae6`.
The Readme is old as well and needs udpates. See new [Dev Docs](DEVELOPMENT.md)(OUTDATED!)

All docs are outdated!

# FQE Benchmark

This benchmark framework is designed to evaluate the performance of state-of-the-art federated query engines (FQEs) 
using the TPC-H benchmark. It provides a comprehensive measuring of query engines by measuring key performance metrics 
such as execution time, CPU usage, memory consumption, and bandwidth utilization. The framework supports multiple 
FQEs and ensures reproducibility and comparability of results. See [Adding a Federated Query Engine](docs/AddFQE.md) 
on how to add more FQEs to the framework.

## Supported Federated Query Engines (FQEs)

- **Dremio**: An open-source data lake engine that enables fast query execution across various data sources without the need for data movement or transformation.
- **Apache Spark**: A unified analytics engine for large-scale data processing, known for its in-memory computing capabilities and versatility in handling batch and stream processing workloads.
- **Trino**: Formerly known as PrestoSQL, Trino is a distributed SQL query engine designed for fast analytic queries across large datasets, capable of querying data from multiple sources, including HDFS, S3, and relational databases.
- **Presto**: Originally developed by Facebook, Presto is a high-performance, distributed SQL query engine for big data, optimized for interactive analytics and capable of querying data from various heterogeneous data sources.

## How It Works

The benchmarking framework utilizes Docker containers to manage the various FQEs and databases. The primary components of the framework include:

- **Benchmarking Application**: Written in Kotlin, it coordinates the execution of queries and collection of performance metrics.
- **Docker Containers**: Used for running the databases and FQEs in isolated environments.


The framework uses the TPC-H benchmark tables, which are distributed across different databases to simulate a federated 
scenario. Performance metrics are collected and analyzed to compare the efficiency of each FQE.

## Setup Instructions

### Prerequisites

- Docker and Docker Compose installed on your system
- Git installed for cloning the repository

##### Important Notes
- Docker Desktop users should enable host networking. Go Settings -> Resources -> Network and check the box for "Enable host networking".

### Setup
1. See [Database Setup](docs/DatabaseSetup.md) for instructions on setting up all databases with the TPC-H benchmark 
dataset.
2. See [FQE Setup](docs/FQESetup.md) for instructions on setting up the FQEs.
3. See [Benchmark Setup](docs/BenchmarkSetup.md) for instructions on setting up the benchmarking application.
4. Build the benchmarking application using the following commands:
   Go to section [Development](#development)

### Running the Benchmark

Go to section [Development](#development) for running the benchmark. This is subject to change.

### Results

After running the benchmark, the results will be stored in the `results` directory. The results include the query execution time, CPU usage, memory consumption, and bandwidth utilization for each query and FQE. 
If not yet installed, install matplotlib and numpy packages. The results are stored in json files and if desired, 
the result files can be merged with `python3 pyplots/merge.py`. Add the flag `--merge-all` if all shall be merged.

```bash
python3 pyplots/generate_results.py
```
This will generate the plots for the last run of the benchmark. The plots will be stored in the `results` directory. 
Adding the `-a` flag will generate the plots for all the runs. Adding the `-t <number>` flag will generate the plots for the last `<number>` runs.


### Development

The recommended IDE for development is IntelliJ IDEA. On Text Editors like VS Code, use these commands to build and run the application:

```bash
./gradlew shadowJar

java -Dio.netty.tryReflectionSetAccessible=true \
    --add-opens=java.base/java.lang=ALL-UNNAMED \
    --add-opens=java.base/java.lang.invoke=ALL-UNNAMED \
    --add-opens=java.base/java.lang.reflect=ALL-UNNAMED \
    --add-opens=java.base/java.io=ALL-UNNAMED \
    --add-opens=java.base/java.net=ALL-UNNAMED \
    --add-opens=java.base/java.nio=ALL-UNNAMED \
    --add-opens=java.base/java.util=ALL-UNNAMED \
    --add-opens=java.base/java.util.concurrent=ALL-UNNAMED \
    --add-opens=java.base/java.util.concurrent.atomic=ALL-UNNAMED \
    --add-opens=java.base/sun.nio.ch=ALL-UNNAMED \
    --add-opens=java.base/sun.nio.cs=ALL-UNNAMED \
    --add-opens=java.base/sun.security.action=ALL-UNNAMED \
    --add-opens=java.base/sun.util.calendar=ALL-UNNAMED \
    --add-opens=java.security.jgss/sun.security.krb5=ALL-UNNAMED \
    -jar build/libs/shadow-1.0-all.jar
```
The --add-opens flags are necessary for Apache Spark to work correctly with Java 11 and 17


### Important

- StatsCollector is apparently not reading the IO correctly. Compare with ``docker stats``. Further investigation is 
  needed.


