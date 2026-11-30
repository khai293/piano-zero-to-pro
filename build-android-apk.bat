@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

where java >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Java JDK 17/21 not found in PATH.
  echo Please install Temurin JDK 21 and Android Studio / Android SDK, then re-run.
  exit /b 1
)

if "%ANDROID_HOME%"=="" if "%ANDROID_SDK_ROOT%"=="" (
  echo [ERROR] ANDROID_HOME or ANDROID_SDK_ROOT is not set.
  echo Please install Android SDK and set ANDROID_HOME, or use the GitHub Actions workflow in .github\workflows\build-android-apk.yml.
  exit /b 1
)

cd /d "%~dp0web"
echo [1/3] Building web assets and syncing Capacitor Android...
call npm run cap:sync
if errorlevel 1 exit /b 1

echo [2/3] Building Debug APK with Gradle...
cd /d "%~dp0web\android"
call gradlew.bat assembleDebug
if errorlevel 1 exit /b 1

set "APK_SRC=%~dp0web\android\app\build\outputs\apk\debug\app-debug.apk"
set "APK_DEST=%~dp0piano-zero-to-pro-debug.apk"
if not exist "%APK_SRC%" (
  echo [ERROR] Expected APK not found at %APK_SRC%
  exit /b 1
)

echo [3/3] Copying APK to %APK_DEST%...
copy /Y "%APK_SRC%" "%APK_DEST%" >nul
echo [DONE] Built Android APK: %APK_DEST%
