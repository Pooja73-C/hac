@echo off
title ExamGuardial Setup
color 0A
echo.
echo  ==========================================
echo    ExamGuardial - Installing ^& Starting
echo  ==========================================
echo.

echo [1/3] Installing backend dependencies...
cd /d "%~dp0backend"
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Backend install failed. Make sure Node.js is installed.
    pause
    exit /b 1
)
echo  Backend ready.
echo.

echo [2/3] Installing student client dependencies...
cd /d "%~dp0frontend\sentinel-client"
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Student client install failed.
    pause
    exit /b 1
)
echo  Student client ready.
echo.

echo [3/3] Installing admin dashboard dependencies...
cd /d "%~dp0frontend\admin-dashboard"
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Admin dashboard install failed.
    pause
    exit /b 1
)
echo  Admin dashboard ready.
echo.

echo  All dependencies installed. Launching services...
echo.

start "Backend - Port 5000" cmd /k "cd /d "%~dp0backend" && npm start"
timeout /t 3 /nobreak >nul

start "Student Client - Port 3000" cmd /k "cd /d "%~dp0frontend\sentinel-client" && npm start"
timeout /t 3 /nobreak >nul

start "Admin Dashboard - Port 3001" cmd /k "cd /d "%~dp0frontend\admin-dashboard" && set PORT=3001 && npm start"

echo.
echo  ==========================================
echo    All 3 services are starting up!
echo.
echo    Student Client  : http://localhost:3000
echo    Admin Dashboard : http://localhost:3001
echo    Backend API     : http://localhost:5000
echo.
echo    Wait ~30 seconds for browsers to open.
echo  ==========================================
echo.
pause
