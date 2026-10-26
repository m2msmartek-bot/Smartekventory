@echo off
cd /d "%~dp0"
python artikelpruefer.py
if errorlevel 1 pause
