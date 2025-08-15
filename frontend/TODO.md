# TODO

- [x] Update the store api url according to the backend api (see bruno)
- [x] Extend Backend API to support getting all query objects of a certain FQE set id

#### Results Page

- [ ] Add all the results as charts and tables. Consider that there is currently no way to group queries. Every FQE has its own query set with different queries and names. This needs big backend changes. Here comes the solution of the query transformer project using python and postgres as the intermediate query language representation. Each postgres query is transformed to the corresponding fqe query with the correct syntax. Only difference to standard postgres queries is the use of table names with the prefix of schema and database name. Due to the nature of missing details in the query transformer project, some queries might fail. TPC-DS is fully tested. TPC-H is not tested yet. Many others may fail. 