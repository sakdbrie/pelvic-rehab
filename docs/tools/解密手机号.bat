@echo off
rem ============================================
rem Phone decrypt helper (dev only)
rem   Double-click : list plaintext phones of all accounts
rem   Command line : decrypt one cipher, e.g.
rem                  this-file.bat "/TMnd4h/..."
rem ============================================
cd /d "%~dp0"

rem Prefer local Python 3.11 (has cryptography installed), fallback to python / py on PATH
set "PYEXE="
if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
if not defined PYEXE where python >nul 2>nul && set "PYEXE=python"
if not defined PYEXE where py >nul 2>nul && set "PYEXE=py"
if not defined PYEXE (
  echo Python 3 not found. Install Python 3, then run: pip install cryptography
  pause
  exit /b 1
)

"%PYEXE%" decrypt_phone.py %*
pause
