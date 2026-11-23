@echo off
cd /d "%~dp0"
title DROP ZONE
python -c "import sys" >nul 2>nul && ( python serve.py & goto done )
py -c "import sys" >nul 2>nul && ( py serve.py & goto done )
echo Python was not found (or only the Microsoft Store stub is installed).
echo Install it from https://www.python.org/downloads/  and TICK "Add python.exe to PATH", then run PLAY.bat again.
:done
echo.
pause
