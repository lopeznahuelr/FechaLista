# Guía de ejecución — FechaLista POC

Documento para correr la demo sin tener que leer el código. Explica qué hay en
cada carpeta, cómo se compila la web y el APK, cómo abrir el emulador Pixel 7 y
cómo se conecta Supabase.

---

## 1. Mapa del proyecto

| Ruta | Qué es | Para qué se usa |
| --- | --- | --- |
| `src/` | Código de la app (React + TypeScript) | Pantallas, estilos, lógica de UI |
| `src/lib/db.ts` | Selector de backend | Sin `.env` usa datos locales; con `.env` usa Supabase |
| `src/lib/remoteDb.ts` | Adaptador Supabase | Auth anónima, lecturas y RPC del ciclo |
| `supabase/schema.sql` | Tablas, políticas (RLS) y funciones | Se corre una vez en Supabase |
| `supabase/seed.sql` | Dos partidos y torneos de ejemplo | Se corre después del schema |
| `supabase/limpiar-demo.sql` | Limpieza de datos de prueba | Se corre antes de una demo pública |
| `.env` | URL y anon key de Supabase | Lo lee el build (no se commitea) |
| `dist/` | Build web generado por Vite | Es lo que se publica en Netlify |
| `android/` | Proyecto nativo generado por Capacitor | No se edita a mano |

## 2. Cómo funciona el build (la parte que suele confundir)

Hay **tres pasos** encadenados:

1. **`npm run build`** → Vite toma `src/` y genera HTML, JS y CSS en `dist/`.
   Es la versión web de la app.
2. **`npx cap sync android`** → Capacitor copia `dist/` dentro de
   `android/app/src/main/assets/public` y actualiza los plugins nativos.
3. **Gradle compila el APK** → empaqueta esos archivos en
   `android/app/build/outputs/apk/debug/app-debug.apk`.

El APK **no tiene un servidor adentro**: es un contenedor Android que abre los
archivos de `dist/` en un WebView (el navegador embebido). Por eso, si cambiás
la web, tenés que volver a hacer los tres pasos para ver el cambio en Android.

Los tres pasos están resumidos en un solo comando:

```powershell
npm run build:android
```

### `.env` y por qué hay que recompilar

Vite lee `.env` **cuando compila** y reemplaza `import.meta.env.VITE_...` por su
valor dentro del bundle. No es una variable que se lea en tiempo de ejecución.

Consecuencia práctica: si cambiás de proyecto Supabase, editar `.env` no alcanza.
Hay que volver a compilar (`npm run build`), sincronizar (`npx cap sync android`)
y reinstalar el APK. La web en Netlify también necesita un nuevo deploy.

Sin `.env`, la app arranca en **modo local**: datos de demo en `localStorage`,
cada dispositivo con su propia copia. Con `.env`, usa **Supabase** y comparte los
datos entre web y Android.

## 3. Requisitos de esta máquina

Ya están instalados:

- Node.js en `C:\Program Files\nodejs`
- JDK 21 en `C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot`
- Android SDK en `C:\Android\Sdk` (platform-tools, emulator, build-tools)
- Emulador virtual `Pixel_7_API_36`

Para comprobar que PowerShell los ve:

```powershell
node -v
java -version
adb version
```

`JAVA_HOME` y `ANDROID_HOME` están definidos a nivel usuario.

## 4. Correr la web en desarrollo

```powershell
npm install        # solo la primera vez
npm run dev
```

Abrir <http://localhost:5173>. La página se recarga sola al guardar cambios.

## 5. Compilar el APK

```powershell
npm run build:android
```

Tarda entre 1 y 2 minutos. La salida queda en:

```
android\app\build\outputs\apk\debug\app-debug.apk
```

Si falla por Java, verificar que `JAVA_HOME` apunte al JDK 21 (la ruta también
está fijada en `android/gradle.properties`).

## 6. Abrir el emulador Pixel 7 con la app

### Opción A — script automático

Desde la raíz del proyecto:

```powershell
.\scripts\android-demo.cmd
```

Hace todo: inicia el emulador si hace falta, espera a que Android arranque,
instala el APK y abre FechaLista.

### Opción B — comandos manuales

1. Iniciar el emulador (dejar esta ventana abierta):

   ```powershell
   & "C:\Android\Sdk\emulator\emulator.exe" -avd Pixel_7_API_36
   ```

2. Esperar a que aparezca la pantalla de inicio de Android. En otra terminal:

   ```powershell
   & "C:\Android\Sdk\platform-tools\adb.exe" install -r .\android\app\build\outputs\apk\debug\app-debug.apk
   & "C:\Android\Sdk\platform-tools\adb.exe" shell am start -n com.fechalista.poc/.MainActivity
   ```

Si `adb` está en el `PATH`, alcanza con `adb install ...` y `adb shell am start ...`.

Para apagar el emulador:

```powershell
adb emu kill
```

### Teléfono físico

1. Activar **Opciones de desarrollador → Depuración USB**.
2. Conectar por USB y aceptar el aviso de la computadora.
3. Verificar con `adb devices` (debe aparecer el teléfono).
4. Instalar con el mismo `adb install -r` o pasar el archivo `.apk` y habilitar
   “Instalar apps desconocidas”.

## 7. Supabase

### Variables

`.env` en la raíz:

```
VITE_SUPABASE_URL=https://<proyecto>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon/publishable key>
```

La **anon key** es pública por diseño: viaja dentro del bundle. La
**service_role** nunca se usa en la app.

### Puesta en marcha de un proyecto

1. Crear el proyecto free en la región **South America (São Paulo)**.
2. Authentication → Sign In / Providers → habilitar **Anonymous sign-ins**.
3. SQL Editor → ejecutar `supabase/schema.sql`.
4. SQL Editor → ejecutar `supabase/seed.sql`.
5. Copiar URL y anon key a `.env`.
6. Recompilar web y APK.

### Cambiar de región

Supabase **no permite cambiar la región de un proyecto existente**. El único
camino es crear un proyecto nuevo en la región deseada y volver a correr los
SQL. Como la demo no tiene datos reales, no hace falta migrar nada.

Regiones disponibles en Sudamérica: **São Paulo (`sa-east-1`)**. No hay región
en Buenos Aires; São Paulo es la más cercana.

Pasos:

1. Crear `fechalista-poc` en São Paulo (free).
2. Habilitar Anonymous sign-ins.
3. Correr `schema.sql` y `seed.sql` (o `limpiar-demo.sql`).
4. Reemplazar las dos variables en `.env`.
5. Avisar para recompilar y reinstalar el APK.
6. Borrar el proyecto viejo cuando el nuevo esté verificado.

### Limpiar datos antes de una demo

`supabase/limpiar-demo.sql` borra perfiles, postulaciones y confirmaciones de
prueba y deja los dos partidos publicados.

Después de limpiar perfiles, los dispositivos que ya tenían sesión vuelven
solos al selector de rol y pueden crear su perfil de demo de nuevo.

### Reiniciar desde la app

El botón **Reiniciar demo** de `/demo` restaura los dos partidos y borra
postulaciones/confirmaciones, pero conserva los perfiles de los dispositivos.
Usa la función `reiniciar_demo()` del schema.

## 8. Pruebas

```powershell
npm run lint          # TypeScript + ESLint + Prettier
npm run test:unit     # Vitest (11 pruebas)
npm run test:e2e      # Playwright (5 pruebas, modo local)
npm run build         # build de producción
```

Los e2e levantan su propio servidor en `http://localhost:5174` con
`.env.test`, que apaga Supabase a propósito. Así las pruebas no tocan la base
real aunque `.env` tenga credenciales.

## 9. Problemas comunes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La app quedó en blanco después de cambiar de proyecto | La sesión guardada apunta a un perfil que ya no existe | Abrir `/ingresar`; si persiste, borrar datos de la app: `adb shell pm clear com.fechalista.poc` |
| “No se pudo abrir la sesión anónima” | Anonymous sign-ins deshabilitado | Authentication → Providers → habilitarlo |
| `DELETE requires a WHERE clause` al reiniciar | `schema.sql` viejo | Volver a correr `supabase/schema.sql` |
| El APK no muestra los últimos cambios | Faltó recompilar/sincronizar | `npm run build:android` y reinstalar |
| `adb` no encuentra el emulador | Emulador apagado o trabado | `adb devices`, reiniciar el emulador |
| El puerto 5173 está ocupado | Otro `npm run dev` corriendo | Cerrarlo o usar `--port 5174` |
| La web de Netlify no comparte datos | Faltan las variables en Netlify | Site configuration → Environment variables y redeploy |
