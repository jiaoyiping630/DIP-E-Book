@echo off
setlocal
pushd "%~dp0"
python "tools\dev_server.py" --open --banner
set "EXIT_CODE=%ERRORLEVEL%"
popd
if not "%EXIT_CODE%"=="0" (
    echo.
    echo [ERROR] Failed to start dev_server.py. Please ensure Python 3.8+ is installed and in PATH.
    pause
    exit /b %EXIT_CODE%
)
