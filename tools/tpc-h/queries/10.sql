SELECT   c_custkey,
         c_name,
         Sum(l_extendedprice * (1 - l_discount)) AS revenue,
         c_acctbal,
         n_name,
         c_address,
         c_phone,
         c_comment
FROM     mariadb.db1.customer,
         mysql.db1.orders,
         postgres.public.lineitem,
         mysql.db1.nation
WHERE    c_custkey = o_custkey
  AND    l_orderkey = o_orderkey
  AND    o_orderdate >= date '1993-08-01'
  AND    o_orderdate <  date '1993-08-01' + interval '3' month
  AND    l_returnflag = 'R'
  AND    c_nationkey = n_nationkey
GROUP BY c_custkey,
         c_name,
         c_acctbal,
         c_phone,
         n_name,
         c_address,
         c_comment
ORDER BY revenue DESC limit 20;