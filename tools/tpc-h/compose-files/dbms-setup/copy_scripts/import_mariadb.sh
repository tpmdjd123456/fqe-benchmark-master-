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

if [ ! -f "commands_mariadb_linux.txt" ]; then
  echo "Error: File 'commands_mariadb_linux.txt' does not exist."
  exit 1
fi

while IFS= read -r command; do
  modified_command=$(echo "$command" | sed "s/sf[0-9]/sf$number/g")
  echo "Running: $modified_command"
  docker exec mariadb mariadb -u mariadb -p123456 -D db1 -e "$modified_command"
done < commands_mariadb_linux.txt

echo "Done!"
