SELECT s_name,
       s_address
FROM   postgres.public.supplier,
       mysql.db1.nation
WHERE  s_suppkey IN (SELECT ps_suppkey
                     FROM   postgres.public.partsupp
                     WHERE  ps_partkey IN (SELECT p_partkey
                                           FROM   postgres.public.part
                                           WHERE  p_name LIKE 'green%')
                       AND ps_availqty > (SELECT 0.5 * SUM(l_quantity)
                                          FROM   postgres.public.lineitem
                                          WHERE  l_partkey = ps_partkey
                                            AND l_suppkey = ps_suppkey
                                            AND l_shipdate >= DATE
                                              '1993-01-01'
                                            AND l_shipdate < DATE
                                                                 '1993-01-01' +
                                                             interval
                                                                 '1' year
                     ))
  AND s_nationkey = n_nationkey
  AND n_name = 'ALGERIA'
ORDER  BY s_name;