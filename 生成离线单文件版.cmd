@echo off
chcp 65001 >nul
title 数字图像处理 · 生成单文件离线教材
echo 正在打包单文件完全离线版 HTML...
python "%~dp0tools\build.py" --mode single
if errorlevel 1 (
    echo.
    echo 构建失败，请检查上方错误信息。
    pause
    exit /b 1
)
echo.
echo 构建完成！输出文件位于："%~dp0dist\数字图像处理-交互教材.html"
pause
