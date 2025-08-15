@echo off

setlocal enabledelayedexpansion

if not exist commands_postgres.txt (
  echo Error: File "commands_postgres.txt" does not exist.
  exit /b 1
)

for /f "tokens=*" %%a in ('type "commands_postgres.txt"') do (
  echo Running: %%a
  call %%a
)

endlocal

echo Done!
