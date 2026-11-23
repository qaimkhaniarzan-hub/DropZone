@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo First run: installing dependencies ^(needs internet, one time only^)...
  call npm install
)
call npm start
