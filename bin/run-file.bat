@echo off
chcp 65001 >nul
echo.
echo [ruoyi-boom] 启动 文件服务 File
echo.

cd /d %~dp0
cd ../plugin-jdk17-ruoyi-file/target

set JAVA_OPTS=-Xms512m -Xmx1024m -XX:MetaspaceSize=128m -XX:MaxMetaspaceSize=512m

java -Dfile.encoding=utf-8 %JAVA_OPTS% -jar plugin-jdk17-ruoyi-file.jar

cd /d %~dp0
pause
