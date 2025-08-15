### TPC-H Data Generator

1. docker build -t tpch-generator .
2. docker run -d -it --rm -v tpch-data:/data --name tpch-generator tpch-generator
(For Windows users: also execute `docker exec -it tpch-generator bash -c "sed -i.bak 's/\r$//g' run.sh"`)
3. docker exec -it tpch-generator bash -c "/run.sh 1"
4. docker stop tpch-generator