@echo off
cd /d "%~dp0"
if not exist "%~dp0MinhHon.exe" (echo Extract the entire game ZIP first. & pause & exit /b 1)
start "" "%~dp0MinhHon.exe" --scare-preview
