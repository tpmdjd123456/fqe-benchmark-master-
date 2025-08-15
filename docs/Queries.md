# Queries

> [!WARNING]
> This is outdated, but there is useful information here for the Benchmark Syntax

## SQL Dialect and Cross-Database Referencing

The benchmark application uses the standard ANSI SQL dialect with one exception: referencing tables from different databases. Currently, only **PostgreSQL**, **MySQL**, and **MariaDB** are supported.

### Schemas for Table References

For fully qualified expressions (FQEs), tables must reside in these schemas:
- **PostgreSQL:** `public`
- **MySQL:** `db1`
- **MariaDB:** `db1`

All databases must be referenced using the same names in every FQE. This allows queries to be defined once and automatically translated for all FQEs.

### Example

Consider two PostgreSQL databases with TPC-H tables. Both databases should be referenced consistently, for instance as `postgres1` and `postgres2`. SQL table references would then look like:
- `postgres1.lineitem`
- `postgres2.customer`


## How to define queries (TPC-H)

The queries from the official TPC-H benchmark primarily differ in the table naming scheme.
All other SQL keywords and clauses used in the benchmark are consistent across SQL dialects 
and are supported by all federated query engines with the same functionality.

All databases (PostgreSQL, MariaDB, MySQL) are loaded with the following tables:

| **Table** |
|-----------|
| customer  |
| lineitem  |
| orders    |
| part      |
| partsupp  |
| supplier  |
| region    |
| nation    |

A regular TPC-H Query like this:
```sql
SELECT o_orderpriority,
       Count(*) AS order_count
FROM   orders
WHERE  o_orderdate >= DATE '1995-01-01'
  AND  o_orderdate <  DATE '1995-01-01' + interval '3' month
  AND EXISTS (SELECT *
              FROM   lineitem
              WHERE  l_orderkey = o_orderkey
              AND    l_commitdate < l_receiptdate)
GROUP BY o_orderpriority
ORDER BY o_orderpriority;
```
Can be changed to:
```sql
SELECT o_orderpriority,
       Count(*) AS order_count
FROM   mysql.orders
WHERE  o_orderdate >= DATE '1995-01-01'
  AND  o_orderdate <  DATE '1995-01-01' + interval '3' month
  AND EXISTS (SELECT *
              FROM   postgres.lineitem
              WHERE  l_orderkey = o_orderkey
              AND    l_commitdate < l_receiptdate)
GROUP BY o_orderpriority
ORDER BY o_orderpriority;
```
In this example the `orders` table is accessed in mysql and `lineitem` from postgres
separated with a dot. In the folder `queries` are many SQL queries pre-made, accessing many TPC-H tables
with more than one database. Feel free to use and change it!