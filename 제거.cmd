@echo off
setlocal
powershell.exe -NoProfile -File "%~dp0setup.ps1" -Remove
set "result=%errorlevel%"
if not "%result%"=="0" echo Removal did not finish. See the message above or README.md.
pause
exit /b %result%
