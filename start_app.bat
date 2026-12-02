@echo off
title DoughCraft — Personal Chef All-Dough Studio
cd /d "%~dp0"
echo ====================================================
echo   DoughCraft (Personal Chef) is starting...
echo   Local: http://localhost:8080
echo ====================================================
echo.
node server.js
pause
