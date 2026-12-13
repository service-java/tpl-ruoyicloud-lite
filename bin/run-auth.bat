@echo off
chcp 65001 >nul
echo.
echo [ruoyi-boom] 启动 认证 Auth
echo.

cd /d %~dp0
cd ../srv-jdk17-ruoyi-auth/target

set JAVA_OPTS=-Xms512m -Xmx1024m -XX:MetaspaceSize=128m -XX:MaxMetaspaceSize=512m

java -Dfile.encoding=utf-8 %JAVA_OPTS% -jar srv-jdk17-ruoyi-auth.jar

cd /d %~dp0
pause
