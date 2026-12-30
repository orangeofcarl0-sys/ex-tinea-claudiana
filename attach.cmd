@echo off
setlocal
node "%~dp0filter\manage.cjs" attach %*
exit /b %errorlevel%
