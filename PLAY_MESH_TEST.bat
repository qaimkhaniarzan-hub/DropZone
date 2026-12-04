@echo off
cd /d "%~dp0"
title DROP ZONE - MESH TEST
set "DZ_QUERY=noshaders=1&skipintro=1&test=1"
call PLAY.bat
