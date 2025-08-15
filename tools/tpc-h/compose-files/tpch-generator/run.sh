#!/bin/bash

shopt -s globstar

cd /tpch-dbgen


echo "Generating data for sf"$1
./dbgen -vf -s $1
mkdir -p /data/sf$1
mv *.tbl /data/sf$1/
