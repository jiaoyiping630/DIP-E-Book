@echo off
chcp 65001 >nul
title 数字图像处理 · 本地阅读与批注工作台
echo 正在启动《数字图像处理》本地免编译阅读与批注服务...
echo 批注将自动保存至 local-notes\annotations.json（已被 Git 忽略，不会上传 GitHub）。
echo.
python "%~dp0tools\dev_server.py" --open
if errorlevel 1 (
    echo.
    echo 启动失败，请确认系统 PATH 中已安装 Python 3.8+。
    pause
)
