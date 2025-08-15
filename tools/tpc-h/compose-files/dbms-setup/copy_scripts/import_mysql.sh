#!/bin/bash

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <number>"
  exit 1
fi

if ! [[ "$1" =~ ^[0-9]+$ ]]; then
  echo "Error: Argument must be a number."
  exit 1
fi

number=$1

if [ ! -f "commands_mysql_linux.txt" ]; then
  echo "Error: File 'commands_mysql_linux.txt' does not exist."
  exit 1
fi

docker exec mysql mysql -u root -proot -e 'SET GLOBAL local_infile=1;'

while IFS= read -r command; do
  modified_command=$(echo "$command" | sed "s/sf[0-9]/sf$number/g")
  echo "Running: $modified_command"
  docker exec mysql mysql -u mysql -p123456 -D db1 -e "$modified_command"
done < commands_mysql_linux.txt

echo "Done!"
