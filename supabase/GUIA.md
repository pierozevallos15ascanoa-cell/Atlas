# Modo clasificatorio en línea: cómo activarlo (Supabase, gratis)

Lo haces una sola vez, desde la computadora o la tablet (unos 10 minutos).

1. **Crea la cuenta y el proyecto**
   - Entra a https://supabase.com, toca **Start your project** y entra con tu cuenta de GitHub.
   - **New project**. Nombre: `atlas`. Elige una contraseña de base de datos y guárdala. Región: **South America (São Paulo)**. Plan: **Free**.
   - Espera 1–2 minutos a que se cree.
2. **Carga las tablas y las preguntas**
   - En el menú de la izquierda: **SQL Editor** → **New query**.
   - Abre `supabase/esquema.sql` en GitHub (botón **Raw**), copia todo, pégalo y toca **Run**. Debe decir *Success*.
   - Repite con `supabase/preguntas.sql` (las 320 preguntas que califica el servidor).
3. **Configura el inicio de sesión**
   - **Authentication** → **Sign In / Providers** → **Email**: que esté activado.
   - Opcional: apaga **Confirm email** para que se pueda jugar apenas se crea la cuenta (si lo dejas encendido, cada uno debe tocar el enlace del correo).
   - **Authentication** → **URL Configuration**: en **Site URL** pon `https://pierozevallos15ascanoa-cell.github.io/Atlas/clasificatoria.html` y agrégala también en **Redirect URLs**.
4. **Pásame dos datos**
   - **Project Settings** → **API** (o **Data API**): copia la **Project URL** (`https://xxxx.supabase.co`) y la clave **anon public** (o *publishable*).
   - Esas dos son públicas: van dentro de la página. **Nunca** me pases la clave `service_role` (ni la contraseña de la base).
   - Yo las pongo en `window.ATLAS_SB` de `scripts/tema.js` y publico.

## Cómo protege el puntaje
- Las preguntas y sus respuestas están ocultas: la página solo recibe el enunciado y las opciones barajadas.
- El servidor califica, mide el tiempo y suma el XP. Nadie puede escribir su XP a mano (las tablas no aceptan cambios desde la página).
- Respuestas en menos de 2,5 s no dan XP y quedan marcadas. También se marcan ritmos raros (muchas partidas o aciertos rapidísimos por hora) en la tabla `banderas`, para revisarlas en **Table Editor**. No hay límite diario de XP.
