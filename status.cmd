@echo off
setlocal
node "%~dp0filter\manage.cjs" status %*
exit /b %errorlevel%
