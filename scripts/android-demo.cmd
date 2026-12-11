@echo off
setlocal
set "ANDROID_HOME=C:\Android\Sdk"
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
set "PATH=%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%PATH%"
set "APK=%~dp0..\android\app\build\outputs\apk\debug\app-debug.apk"

if not exist "%APK%" (
  echo [ERROR] No existe el APK.
  echo Compilalo primero con: npm run build:android
  pause
  exit /b 1
)

adb devices | find "emulator-" >nul
if errorlevel 1 (
  echo [1/3] Iniciando el emulador Pixel 7...
  start "" "%ANDROID_HOME%\emulator\emulator.exe" -avd Pixel_7_API_36
) else (
  echo [1/3] El emulador ya esta iniciado.
)

echo [2/3] Esperando a que Android termine de arrancar...
adb wait-for-device
:esperar
for /f %%i in ('adb shell getprop sys.boot_completed 2^>nul') do set "BOOT=%%i"
if not "%BOOT%"=="1" (
  timeout /t 2 /nobreak >nul
  goto esperar
)

echo [3/3] Instalando y abriendo FechaLista...
adb install -r "%APK%" >nul
adb shell am start -n com.fechalista.poc/.MainActivity >nul
echo Listo. La app se abre en el emulador.
endlocal
