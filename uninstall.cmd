@echo off
setlocal
node "%~dp0filter\manage.cjs" uninstall %*
exit /b %errorlevel%
