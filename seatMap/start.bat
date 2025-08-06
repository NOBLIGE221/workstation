@echo off
echo 正在启动智能工位管理看板系统...
echo.

REM 检查是否安装了Python
python --version >nul 2>&1
if %errorlevel% == 0 (
    echo 使用Python启动本地服务器...
    python -m http.server 8000
) else (
    REM 检查是否安装了Node.js
    node --version >nul 2>&1
    if %errorlevel% == 0 (
        echo 使用Node.js启动本地服务器...
        npx http-server -p 8000
    ) else (
        echo 未检测到Python或Node.js，请手动启动本地服务器
        echo 或者直接在浏览器中打开 index.html 文件
        pause
    )
) 