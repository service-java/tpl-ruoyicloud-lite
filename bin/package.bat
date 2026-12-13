@echo off
chcp 65001 >nul
echo.
echo [ruoyi-boom] 打包全部模块（跳过测试）
echo.

cd /d %~dp0
cd ..

call mvn clean package -DskipTests

cd /d %~dp0
pause
