@echo off
setlocal
powershell.exe -NoProfile -File "%~dp0setup.ps1"
set "result=%errorlevel%"
if not "%result%"=="0" echo Setup did not finish. See the message above or README.md.
pause
exit /b %result%
