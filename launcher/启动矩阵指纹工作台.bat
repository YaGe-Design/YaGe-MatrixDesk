@echo off
chcp 65001 >nul 2>&1
setlocal
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "MATRIXDESK_DATA=%ROOT%\Data"
if not exist "%MATRIXDESK_DATA%" mkdir "%MATRIXDESK_DATA%"
start "" "%ROOT%\App\MatrixDesk.exe"
exit /b 0
