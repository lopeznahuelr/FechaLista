# FechaLista

Sistema único de FechaLista: home público, login por rol, panel de administración,
panel de árbitros y publicación pública de jornadas.

- Web: Ionic React + Vite
- Android / iOS: Capacitor
- Backend: Supabase (Postgres, RLS y RPC)

## Desarrollo

```powershell
npm install
npm run dev
```

Abrir `http://localhost:5173`.

## Roles

| Rol           | Acceso                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------- |
| Administrador | Cuenta guardada en `v3_administradores`; se crea y edita desde Usuarios > Administradores. La cuenta inicial es `Administrador` / `Admin.@1234` |
| Organización  | Se registra desde `/login?modo=organizador`                                                         |
| Árbitro       | Crea su perfil en `/arbitro/perfil?nuevo=1` y queda pendiente hasta que un administrador lo aprueba |

El login detecta el rol automáticamente a partir del email y la contraseña.

## Rutas

| Ruta                 | Pantalla                                               |
| -------------------- | ------------------------------------------------------ |
| `/`                  | Home público (blog, sponsors y llamados a la acción)   |
| `/login`             | Ingreso y registros                                    |
| `/publicar`          | Publicar una jornada sin cuenta (genera código y link) |
| `/j/:codigo`         | Jornada pública                                        |
| `/admin`             | Jornadas (administrador)                               |
| `/admin/arbitros`    | Revisión de árbitros                                   |
| `/admin/torneos`     | Torneos disponibles en el selector                     |
| `/admin/jornada/:id` | Detalle de una jornada                                 |
| `/arbitro`           | Panel del árbitro                                      |
| `/arbitro/perfil`    | Perfil del árbitro                                     |
| `/organizador`       | Panel de la organización                               |
| `/organizador/nueva` | Publicar una jornada desde la cuenta                   |
| `/sponsors`          | Sponsors                                               |

Las rutas antiguas (`/v3`, `/demo`, `/ingresar`, `/registro`) redirigen al sistema
actual.

## Datos

Sin `.env`, la app funciona 100 % en `localStorage` (útil para desarrollo y
tests). Con Supabase configurado, web y Android comparten la misma base.

1. Crear el proyecto en Supabase.
2. SQL Editor → ejecutar `supabase/schema-v3.sql` (proyecto nuevo) o las
   migraciones pendientes en `supabase/` (base existente).
3. Copiar Project URL y anon key a `.env`:

   ```env
   VITE_SUPABASE_URL=https://<proyecto>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon-key>
   ```

4. `npm run build` y `npx cap sync android` para que las variables queden
   incluidas en el build nativo.

### Migración para una base existente

Si la base ya tenía las tablas `v3_*`, ejecutar en el SQL Editor:

```text
supabase/migration-unificar.sql   (si todavía no se aplicó)
supabase/migration-dni.sql        (DNI, email obligatorio y publicación de jornadas)
supabase/migration-torneos.sql    (catálogo de torneos administrado desde el panel)
supabase/migration-organizadores.sql
supabase/migration-fotos-perfil.sql
supabase/migration-administradores.sql (cuentas de administrador y cuenta inicial)
```

La app no puede ejecutar SQL por su cuenta: la migración se aplica desde el
panel de Supabase.

## Seguridad

Esta etapa es una POC: las contraseñas se guardan en claro y las políticas RLS
son abiertas para `anon`. No usar con datos reales hasta reemplazar el login por
Supabase Auth y cerrar las políticas por rol.

## Calidad

```powershell
npm run lint          # TypeScript + ESLint + Prettier
npm run test:unit     # Vitest
npm run test:e2e      # Playwright
npm run build         # build de producción
```

Los e2e levantan Vite en `http://localhost:5174` con `--mode test`, que carga
`.env.test` y fuerza los datos locales.

## Android

Compilar web + APK:

```powershell
npm run build:android
```

El APK queda en `android/app/build/outputs/apk/debug/app-debug.apk` y se copia a
`release/FechaLista-demo.apk`.

Requisitos de esta máquina:

- Android SDK en `C:\Android\Sdk`
- JDK 21 en `C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot`
- AVD `Pixel_7_API_36`

```powershell
npm run build
npx cap sync android
npx cap open android
```

Abrir el emulador, instalar y lanzar:

```powershell
.\scripts\android-demo.cmd
```

Para un teléfono físico, activar **Depuración USB** y ejecutar
`adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

## iOS

Proyecto generado en `ios/`. El build requiere macOS con Xcode:

```bash
npx cap open ios
```

## Estructura

```
src/
  components/v3/   shell, UI y formularios compartidos
  context/         sesión + datos (V3Context)
  lib/v3/          tipos, reglas locales y adaptador Supabase
  pages/           home, login, sponsors y pantallas de la plataforma
  theme/           tokens y estilos
supabase/          esquema y migraciones
e2e/               pruebas Playwright
scripts/           android-demo.cmd (emulador + APK)
android/           proyecto nativo
ios/               proyecto nativo
```
