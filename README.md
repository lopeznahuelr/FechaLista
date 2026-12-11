# FechaLista POC

Validación mobile-first del ciclo de asignación de FechaLista 2.0:
publicar → postularse → elegir → **confirmar**.

- Web: Ionic React + Vite
- Android / iOS: Capacitor
- Backend previsto: Supabase (auth anónima, Postgres, RLS, RPC)

## Desarrollo

```powershell
npm install
npm run dev
```

Abrir `http://localhost:5173`.

## Rutas

| Ruta | Pantalla |
| --- | --- |
| `/` | Landing |
| `/ingresar` | Selector de rol (organizador / árbitro) |
| `/organizador` | Panel del organizador |
| `/organizador/partido/:id` | Detalle y postulantes |
| `/arbitro` | Panel del árbitro |
| `/registro` | Wizard de alta de árbitro |
| `/demo` | Panel de demo (contadores + reset) |

## Datos

Sin `.env`, la app usa datos de demo en `localStorage` (6 árbitros ficticios,
2 partidos, 3 postulaciones). El botón **Reiniciar datos** del panel `/demo`
vuelve al estado inicial. Cada dispositivo tiene su propia copia: sirve para
probar el flujo completo en uno solo.

Con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, la app usa el proyecto de
Supabase y **web y Android comparten los mismos datos**:

1. Crear el proyecto free `fechalista-poc` (región São Paulo).
2. Authentication → Providers → habilitar **Anonymous sign-ins**.
3. SQL Editor → ejecutar `supabase/schema.sql` y después `supabase/seed.sql`.
4. Copiar Project URL y anon key a `.env`.
5. `npm run build` y `npx cap sync android` (las variables se inlinean en el
   build).

Cada dispositivo abre una sesión anónima propia. El organizador publica con su
usuario y el árbitro crea su perfil con el wizard (o con **Entrar con perfil de
demo**). La lista de partidos y los contadores se refrescan cada 3 segundos.

**Reiniciar demo** en Supabase restaura los dos partidos de ejemplo y borra las
postulaciones y confirmaciones compartidas; los perfiles de árbitro se
conservan. Para volver a cero también los perfiles, borrá las filas de
`perfiles`, `perfiles_privados` y `usuarios_roles` desde el Table Editor.

### Deploy web (Netlify)

El repo ya incluye `netlify.toml` y `public/_redirects` para que las rutas de
React Router funcionen al refrescar.

1. Netlify → **Add new site** → importar esta carpeta/repo.
2. Build command `npm run build`, publish directory `dist`.
3. Site configuration → Environment variables: cargar
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (se inlinean en el build).
4. Deploy. Sin esas variables el sitio queda en modo local por visitante y no
   comparte datos entre web y Android.

### Preparar la demo cruzada

Antes de la llamada, para arrancar sin datos de prueba:

1. SQL Editor → ejecutar `supabase/limpiar-demo.sql` (borra perfiles,
   postulaciones y confirmaciones de prueba y deja los dos partidos publicados).
2. Abrir `/demo` en la web y en el Android y verificar que digan
   **Supabase · sesión anónima** y los mismos contadores.

En cada dispositivo:

1. Web: abrir `/ingresar` y entrar como **organizador**.
2. Android: abrir `/ingresar`, tocar **Entrar con perfil de demo** (crea un
   perfil ficticio para ese dispositivo) y postularse al partido.
3. Web: abrir el partido, elegir al árbitro y mostrarlo como **Árbitro elegido**.
4. Android: tocar **Confirmar asistencia**; en la web, a los 3 segundos, la
   fecha pasa a **Confirmada**.

**Reiniciar demo** en `/demo` repite desde cero el ciclo de partidos sin borrar
los perfiles de los dispositivos.

## Calidad

```powershell
npm run lint          # TypeScript + ESLint + Prettier
npm run test:unit     # Vitest (store local + adaptador Supabase mockeado)
npm run test:e2e      # Playwright: landing, demo, wizard y ciclo elegir → confirmar
npm run build         # build de producción
```

Los e2e usan el servidor de Vite en `http://localhost:5174` (lo levantan solos
si no está corriendo), un viewport Pixel 7 y `--mode test`, que carga
`.env.test` y fuerza los datos locales. Así las pruebas no dependen del
proyecto de Supabase aunque exista un `.env` con credenciales.

## Android

Guía paso a paso (emulador, APK, teléfono físico y problemas comunes):
`docs/GUIA-DEMO.md`.

Compilar web + APK en un solo comando:

```powershell
npm run build:android
```

Abrir el emulador Pixel 7, instalar el APK y lanzar la app:

```powershell
.\scripts\android-demo.cmd
```

El APK queda en `android/app/build/outputs/apk/debug/app-debug.apk` y también
se copia a `release/FechaLista-demo.apk` para pasarlo a un teléfono.

Requisitos ya instalados en esta máquina:

- Android SDK en `C:\Android\Sdk` (`ANDROID_HOME` y `ANDROID_SDK_ROOT` a nivel usuario)
- JDK 21 en `C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot` (`JAVA_HOME` a nivel usuario)
- AVD `Pixel_7_API_36` (Android 36, Google APIs, x86_64) con aceleración WHPX

```powershell
npm run build
npx cap sync android
npx cap open android
```

Si `gradlew.bat` no encuentra Java, la ruta está fijada en
`android/gradle.properties` (`org.gradle.java.installations.paths`).

APK debug: `android/app/build/outputs/apk/debug/app-debug.apk`.

Abrir el emulador de la demo:

```powershell
& "C:\Android\Sdk\emulator\emulator.exe" -avd Pixel_7_API_36
```

Instalar y abrir en el emulador:

```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.fechalista.poc/.MainActivity
```

Para un teléfono físico, activar **Depuración USB**, conectarlo y correr el
mismo `adb install -r`, o pasarle el archivo `app-debug.apk` y habilitar
“Instalar apps desconocidas”.

## iOS

Proyecto generado en `ios/`. El build requiere macOS con Xcode:

```bash
npx cap open ios
```

## Estructura

```
src/
  components/    AppShell, PlaceholderPage
  context/       AppContext (sesión + acciones)
  lib/           tipos, datos demo, store local, adaptador Supabase
  pages/         landing, paneles, registro, demo
  theme/         tokens y estilos
supabase/        schema.sql, seed.sql, limpiar-demo.sql
e2e/             pruebas Playwright del flujo completo
scripts/         android-demo.cmd (emulador + APK)
android/         proyecto nativo
ios/             proyecto nativo
docs/PROPUESTA.md
docs/GUIA-DEMO.md
```
