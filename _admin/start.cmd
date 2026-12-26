@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node -e "if(+process.versions.node.split('.')[0]<22)process.exit(1)"
if errorlevel 1 (
 echo Please install Node.js 24 LTS from https://nodejs.org/
 pause
 exit /b 1
)
if not exist "node_modules\.package-lock.json" (
 call npm ci --ignore-scripts --no-fund --no-audit
 if errorlevel 1 (
 pause
 exit /b 1
 )
)
node server.mjs
pause
