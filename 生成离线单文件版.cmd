@echo off
setlocal
pushd "%~dp0"
python "tools\build.py" --mode single --banner
set "EXIT_CODE=%ERRORLEVEL%"
popd
if not "%EXIT_CODE%"=="0" (
    echo.
    echo [ERROR] Build failed. Please check the error message above.
    pause
    exit /b %EXIT_CODE%
)
if /i not "%~1"=="--no-pause" pause
