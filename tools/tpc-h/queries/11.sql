SELECT ps_partkey,
       Sum(ps_supplycost * ps_availqty) AS total_value
FROM   postgres.public.partsupp,
       postgres.public.supplier,
       mysql.db1.nation
WHERE  ps_suppkey = s_suppkey
  AND  s_nationkey = n_nationkey
  AND  n_name = 'MOZAMBIQUE'
GROUP  BY ps_partkey
HAVING Sum(ps_supplycost * ps_availqty) > (SELECT
                                                 Sum(ps_supplycost * ps_availqty) * 0.0001000000
                                           FROM  postgres.public.partsupp,
                                                 postgres.public.supplier,
                                                 mysql.db1.nation
                                           WHERE ps_suppkey = s_suppkey
                                             AND s_nationkey = n_nationkey
                                             AND n_name = 'MOZAMBIQUE')
ORDER  BY total_value DESC;