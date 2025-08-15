@echo off

setlocal enabledelayedexpansion

if not exist commands_mariadb.txt (
  echo Error: File "commands_mariadb.txt" does not exist.
  exit /b 1
)

for /f "tokens=*" %%a in ('type "commands_mariadb.txt"') do (
  echo Running: %%a
  call %%a
)

endlocal

echo Done!
