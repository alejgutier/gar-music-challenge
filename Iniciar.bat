@echo off
setlocal
cd /d "%~dp0" || exit /b 1

py -3 --version >nul 2>&1
if not errorlevel 1 (
    py -3 "iniciar.py" || goto error
    exit /b 0
)

python --version >nul 2>&1
if errorlevel 1 (
    echo Instala Python 3 y vuelve a abrir Iniciar.bat. Consulta WINDOWS.md.
    goto error
)

python "iniciar.py" || goto error
exit /b 0

:error
pause
exit /b 1
