@echo off
setlocal
node "%~dp0filter\manage.cjs" install %*
exit /b %errorlevel%
