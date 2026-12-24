@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PY=python
where python >nul 2>nul || set PY=F:\Python311\python.exe
start "" "http://localhost:8080/"
%PY% -m http.server 8080
