# FechaLista 2.0 — POC móvil del ciclo de asignación

Documento de acompañamiento para la demo. Resume qué se construyó, qué
decisiones del MVP valida y cómo sigue la integración con el proyecto real.

---

## 1. Qué es esto

Una POC funcional e independiente del repositorio 1.x, en
`C:\Proyectos\fechalista-poc`, que corre como **app híbrida (web + Android +
iOS configurado)** con una sola base de código.

No reemplaza al sitio Astro: toma su identidad visual (paleta, tipografías,
logo e imágenes) y construye encima el flujo que hoy no existe:

> un organizador publica una fecha → los árbitros se postulan → el organizador
> elige → **el árbitro confirma** → la fecha queda cubierta.

La POC valida la parte del roadmap 2.0 que decide si el producto tiene sentido:
**F4 (publicación y postulaciones)** y **F5 (asignación y confirmación)**.

---

## 2. Qué decisiones del MVP valida

| Decisión | Cómo se ve en la POC |
| --- | --- |
| **#5 — El árbitro debe confirmar** | Elegir no cierra la fecha: el partido pasa a “Árbitro elegido” y solo queda “Confirmado” cuando el árbitro acepta. |
| **#8 — DNI, nacimiento, WhatsApp y email nunca públicos** | El perfil público muestra nombre, zona, modalidades, experiencia y bio. El contacto vive aparte (`perfiles_privados`) y solo lo lee su dueño. |
| **#12 — Apps nativas fuera del MVP** | La POC no propone apps nativas: es una **validación mobile-first** del ciclo, empaquetada con Capacitor para mostrarla en Android sin cambiar el rumbo del producto. |
| **Ambos roles en ambos entornos** | Organizador y árbitro usan la misma app. En la demo se cambia de rol en el acto, en Android y en la web. |
| **Supabase free** | Esquema, RLS y RPCs listos en `supabase/`; los datos de la demo son 100 % ficción. |
| **No tocar el repo real** | Proyecto separado. La integración posterior es portar componentes a `/app`, no reescribir el sitio. |

---

## 3. Stack

- **Ionic React 9 + Vite + TypeScript**
- **Capacitor 9** (Android + iOS)
- **Supabase** (`@supabase/supabase-js`): auth anónima, Postgres, RLS y RPCs
- Tipografías y assets tomados del sitio en producción
- Sin backend propio: las transiciones de estado van por RPC, no por updates
  directos desde el cliente

---

## 4. Cómo correrla

```powershell
# Web (dev)
npm run dev

# Build de producción
npm run build

# Android (requiere SDK + emulador/dispositivo)
npx cap sync android
npx cap open android
# o por consola:
cd android; .\gradlew.bat assembleDebug
```

Requisitos: Android SDK en `C:\Android\Sdk` y JDK 21
(`C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot`). El AVD de la demo es
`Pixel_7_API_36`.

El APK de debug queda en
`android/app/build/outputs/apk/debug/app-debug.apk`.

### Variables de entorno

Crear `.env` a partir de `.env.example`:

```
VITE_SUPABASE_URL=https://<proyecto>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Sin variables, la app funciona con **datos locales de demo** persistidos en el
dispositivo. Con variables, se conecta al proyecto de Supabase y comparte los
datos entre web y Android (sesión anónima por dispositivo, refresco cada 3 s).
En Netlify, las mismas variables se cargan en Site configuration → Environment
variables antes del build (quedan horneadas en el bundle).

### Supabase

1. Crear proyecto free `fechalista-poc` (región São Paulo).
2. Authentication → Providers → habilitar **Anonymous sign-ins**.
3. SQL Editor → ejecutar `supabase/schema.sql` y luego `supabase/seed.sql`.
4. Settings → API → copiar Project URL y anon key a `.env`.
5. Rebuild (`npm run build`) y `npx cap sync`.

Notas de la POC:

- El organizador publica con su `organizador_id`, pero **la organización es
  compartida** entre los dispositivos de la demo: cualquier usuario autenticado
  puede elegir en un partido abierto. En el producto real se valida membresía.
- `perfiles_privados` (WhatsApp, email, DNI, nacimiento) sigue con RLS de dueño.
- **Reiniciar demo** restaura los dos partidos de ejemplo y limpia postulaciones
  y confirmaciones; conserva los perfiles.

---

## 5. Guion de demo (60–90 segundos)

**Preparación:** emulador Pixel 7 con la app abierta en `/demo`; notebook con la
web abierta en `/demo`; datos reiniciados. En cada dispositivo, entrar una vez
como organizador y crear el perfil de árbitro con **Entrar con perfil de demo**
(Android: Nicolás; web: otro nombre). Confirmar que `/demo` diga
“Supabase · sesión anónima”.

1. **Web / organizador** — Publicar un partido: torneo, categoría, fecha, cancha
   y honorario. Queda “Buscando árbitro”.
2. **Android / árbitro** — Entrar como Nicolás, ver la convocatoria, postularse
   con un mensaje.
3. **Web / organizador** — Abrir el partido: aparece Nicolás junto a los demás
   postulantes. Elegirlo. El estado pasa a **“Árbitro elegido”**, no a
   confirmado.
4. **Android / árbitro** — Sección “Te eligieron”: **Confirmar asistencia**.
5. **Web / organizador** — El partido pasa a **“Confirmado”**. Remate: cambiar
   de rol en Android y mostrar que el organizador también funciona en la app, y
   el árbitro en la web.

Frase de cierre: *“La elección no es la confirmación. Eso es lo que el MVP
necesita y lo que acabamos de ver funcionando en dos plataformas.”*

---

## 6. Mapa POC → proyecto 2.0

| POC | Proyecto real |
| --- | --- |
| `src/pages/Home.tsx`, `Home.css` | Reutilizar como base del rediseño del landing |
| `src/pages/Organizador.tsx` + `PartidoOrganizador.tsx` | Portar a `app/` como flujo F4/F5 |
| `src/pages/ArbitroPanel.tsx` | Portar como vista del árbitro (postularse / confirmar) |
| `src/pages/Registro.tsx` | Reemplazar el wizard actual por el de 5 pasos conectado a Supabase |
| `src/lib/localDb.ts` | Solo demo: reemplazar por el cliente Supabase |
| `supabase/schema.sql` | Base para las migraciones reales (ya incluye RLS y RPCs) |
| `src/theme/*` | Tokens ya alineados con el sitio |

### Cambios de producto que la POC sugiere

- Guardar el **estado del partido** (`publicado / asignado / confirmado`) como
  columna explícita, no derivarlo solo de la asignación.
- Hacer que **elegir** y **confirmar** sean operaciones atómicas en el servidor
  (RPC transaccional) para evitar carreras entre organizador y árbitro.
- Registrar **quién confirmó y cuándo** para métricas de confiabilidad
  (base del historial y la reputación).
- Notificar al árbitro elegido por push/WhatsApp; la confirmación no puede
  depender de que abra la app.

---

## 7. Estado y próximos pasos

Listo:

- [x] Proyecto Ionic + Vite + Capacitor con identidad del sitio
- [x] Landing reconstruido (hero, stats, torneos, FAQ, footer)
- [x] Panel organizador: publicar, ver postulantes, elegir
- [x] Panel árbitro: postularse, confirmar, ver historial
- [x] Panel demo con contadores, estado técnico y reset
- [x] Wizard de registro de árbitro (5 pasos)
- [x] Esquema Supabase + RLS + RPCs + seed
- [x] Adaptador remoto (auth anónima + RPCs + refresco cada 3 s)
- [x] Pruebas: Vitest (store + adaptador) y Playwright (wizard y ciclo elegir → confirmar)
- [x] Android: proyecto nativo, APK debug y AVD Pixel 7
- [x] iOS: proyecto generado (sin build local por estar en Windows)

Pendiente para la demo final:

- [ ] Crear el proyecto Supabase y cargar `.env`
- [ ] Probar el ciclo cruzado web ↔ Android contra el proyecto real
- [ ] Deploy web en Netlify (link público)
- [ ] Reemplazar el WhatsApp de ejemplo por el número real
- [ ] Confirmar nombre de paquete (`com.fechalista.poc`) y número de contacto
