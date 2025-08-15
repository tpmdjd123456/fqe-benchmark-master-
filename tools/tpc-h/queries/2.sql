SELECT s_acctbal,
       s_name,
       n_name,
       p_partkey,
       p_mfgr,
       s_address,
       s_phone,
       s_comment
FROM   postgres.public.part,
       postgres.public.supplier,
       postgres.public.partsupp,
       mysql.db1.nation,
       mysql.db1.region
WHERE  p_partkey = ps_partkey
  AND s_suppkey = ps_suppkey
  AND p_size = 30
  AND p_type LIKE '%STEEL'
  AND s_nationkey = n_nationkey
  AND n_regionkey = r_regionkey
  AND r_name = 'ASIA'
  AND ps_supplycost = (SELECT Min(ps_supplycost)
                       FROM   postgres.public.partsupp,
                              postgres.public.supplier,
                              mysql.db1.nation,
                              mysql.db1.region
                       WHERE  p_partkey = ps_partkey
                         AND s_suppkey = ps_suppkey
                         AND s_nationkey = n_nationkey
                         AND n_regionkey = r_regionkey
                         AND r_name = 'ASIA')
ORDER  BY s_acctbal DESC,
          n_name,
          s_name,
          p_partkey
LIMIT  100;