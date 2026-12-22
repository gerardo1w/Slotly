@echo off
title Slotly - Backend Spring Boot
echo ==============================================
echo  Iniciando Backend Spring Boot (Puerto 8080)
echo ==============================================
set JAVA_HOME=C:\Program Files\Java\jdk-21.0.10
set PATH=%JAVA_HOME%\bin;%PATH%
cd /d "%~dp0Backeng-RC"
java -jar target\reservacanchas-0.0.1-SNAPSHOT.jar
pause
