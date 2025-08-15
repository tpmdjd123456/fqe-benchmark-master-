# Instructions for setting up each Federated Query Engine (FQE)

Here are the instructions for setting up each Federated Query Engine (FQE) in the benchmarking framework. If you 
want to add a new FQE, see [Adding a Federated Query Engine](AddFQE.md) and add strtup instructions in this file. 
Replace `<number_of_workers>` with the number of workers you want to start for the FQE.

### Starting Presto

```bash
cd compose-files/presto-compose
docker compose up -d --scale presto-worker=<number_of_workers>
```

### Starting Trino

```shell
cd compose-files/trino-compose
docker compose up -d --scale trino-worker=<number_of_workers>
```

### Starting Dremio

```shell
cd compose-files/dremio-compose
docker compose up -d --scale dremio-worker=<number_of_workers>
```
After Dremio is started, Dremio needs to set up with a registration and adding the data sources in the Dremio Web UI.
This python script `compose-files/dremio-compose/addDatabases.py` will do the registration and add the data sources MySQL, PostgreSQL, and MariaDB to Dremio.

### Starting Spark

```shell
cd compose-files/spark-compose
docker compose up -d --scale spark-worker=<number_of_workers>
```
After Apache Spark is started, similarly in Dremio, you'll need to start the script
`.\load_db.bat` for Windows or `./load_db.sh` for Unix Systems


