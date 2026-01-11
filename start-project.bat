@echo off
chcp 65001 >nul
echo.
echo ========================================
echo    نظام إدارة السائقين - ذوق الخيال
echo ========================================
echo.
echo جاري تشغيل السيرفر...
echo.

cd backend
start "Backend Server" cmd /k "node server-sqlite.js"
cd ..

timeout /t 3 /nobreak >nul

echo جاري تشغيل الواجهة...
start "Frontend" cmd /k "npm run dev"

timeout /t 5 /nobreak >nul

echo.
echo ========================================
echo    المشروع جاهز!
echo ========================================
echo.
echo    Backend: http://localhost:5000
echo    Frontend: http://localhost:3000
echo.
echo    بيانات الدخول:
echo    المستخدم: 2414239299
echo    كلمة المرور: Aa123456@
echo.
echo ========================================
echo.

start http://localhost:3000

pause
