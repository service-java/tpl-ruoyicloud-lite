@echo off
chcp 65001 >nul
echo.
echo [ruoyi-boom] 清理全部 target
echo.

cd /d %~dp0
cd ..

call mvn clean

cd /d %~dp0
pause
