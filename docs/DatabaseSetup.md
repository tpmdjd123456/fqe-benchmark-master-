# Data Setup

The benchmarking framework uses the TPC-H benchmark tables, which are distributed across 
different databases to simulate a federated scenario. The tables are distributed across the 
following databases:

The following steps describe how to set up the databases with the TPC-H benchmark dataset.

---

**1.** Build a volume with the TPC-H benchmark dataset with a TPC-H Data Generator Container. Run the following command 
to create the volume:

```bash
cd compose-files/tpch-generator
docker build -t tpch-data-generator .
docker run --rm -v tpch-data:/data --name tpch-data-generator tpch-data-generator
docker exec tpch-data-generator bash -c "/run.sh x"
docker stop tpch-data-generator
```

Replace `x` with the scale factor for the TPC-H dataset (e.g., 1 for a 1GB dataset).

Before going to step 2, create the docker network fqe-network only once: `docker network create fqe-network`

---

**2.** Start the MySQL, PostgreSQL, and MariaDB containers with the TPC-H benchmark dataset. Run the following 
command to start the containers:

```bash
cd ../compose-files/dbms-setup
docker compose up -d
```

---

**3.** Import the TPC-H benchmark dataset into the MySQL, PostgreSQL, and MariaDB databases. Run the following command to import the dataset:

```bash
cd copy_scripts
bash ./import_mysql.sh x
bash ./import_postgres.sh x
bash ./import_mariadb.sh x
```

