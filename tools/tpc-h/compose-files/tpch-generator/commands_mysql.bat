@echo off

setlocal enabledelayedexpansion

if not exist commands_mysql.txt (
  echo Error: File "commands_mysql.txt" does not exist.
  exit /b 1
)

for /f "tokens=*" %%a in ('type "commands_mysql.txt"') do (
  echo Running: %%a
  call %%a
)

endlocal

echo Done!
