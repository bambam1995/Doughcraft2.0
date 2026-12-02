@echo off
title Create Raspberry Pi Deployment Bundle — DoughCraft
cd /d "%~dp0"

echo ====================================================
echo   Packaging DoughCraft (Personal Chef) for Pi 5...
echo ====================================================

tar -a -c -f personal-chef-pi.zip server.js recipeImporter.js package.json setup-pi.sh README.md start_app.bat public

echo.
echo ====================================================
echo   Bundle created: personal-chef-pi.zip
echo   Ready to deploy to Raspberry Pi 5!
echo ====================================================
pause
