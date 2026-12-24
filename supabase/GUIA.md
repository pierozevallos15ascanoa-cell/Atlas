# Modo clasificatorio en línea: cómo activarlo (Supabase, gratis)

> **Estado:** ya está hecho. El proyecto existe, las tablas y las 320 preguntas están cargadas y la página ya tiene la URL y la clave pública. Solo falta el paso 3 (inicio de sesión), que se hace en el panel de Supabase.

Lo haces una sola vez, desde la computadora o la tablet (unos 10 minutos).

1. **Crea la cuenta y el proyecto**
   - Entra a https://supabase.com, toca **Start your project** y entra con tu cuenta de GitHub.
   - **New project**. Nombre: `atlas`. Elige una contraseña de base de datos y guárdala. Región: **South America (São Paulo)**. Plan: **Free**.
   - Espera 1–2 minutos a que se cree.
2. **Carga las tablas y las preguntas**
   - En el menú de la izquierda: **SQL Editor** → **New query**.
   - **Lo más fácil:** abre `supabase/todo.sql` (trae los tres archivos juntos) en https://raw.githubusercontent.com/pierozevallos15ascanoa-cell/Atlas/main/supabase/todo.sql, copia todo (Ctrl+A, Ctrl+C), pégalo y toca **Run**. Debe decir *Success*. Si lo haces así, sáltate las dos líneas siguientes.
   - O uno por uno: abre `supabase/esquema.sql` en GitHub (botón **Raw**), copia todo, pégalo y toca **Run**. Debe decir *Success*.
   - Repite con `supabase/preguntas.sql` (las 320 preguntas que califica el servidor).
   - Repite con `supabase/multijugador.sql` (las salas en vivo: partida rápida, sala con amigos y código).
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

## Multijugador en vivo (pestaña «En vivo»)
- **Partida rápida**: te junta con quien esté buscando con el mismo tema; empieza sola a los 12 s de que entre el último (con 2 o más) o al llegar a 8.
- **Sala con amigos**: el anfitrión elige tema, número de preguntas (5–20) y segundos (15–45), comparte el código de 5 letras o el enlace (`clasificatoria.html#sala=CODIGO`) y la empieza cuando quiere.
- Todos ven la misma pregunta a la vez; el servidor lleva el reloj y califica. Acertar = 600 puntos + hasta 400 por rapidez + 50 por racha. Si todos responden antes, se revela antes.
- XP al final (solo con 2 o más jugadores): 4 por acierto + 25/12/6 por puesto (el bono pide al menos 1 acierto). Respuestas en menos de 1,5 s no puntúan y se marcan; más de 12 salas con XP en una hora se marcan y dejan de dar XP.
- La página consulta el estado cada 1 s solo mientras hay una pregunta abierta (cada 2 s en la sala de espera; en la cuenta regresiva y al revelar, una vez al terminar). El servidor no reenvía lo que la página ya tiene (texto de la pregunta, explicación, datos de la sala). Medido: ~0,5 consultas por segundo y ~370 bytes por consulta por jugador. No hace falta activar Realtime.
- Si ya habías corrido `todo.sql` o `multijugador.sql` antes, vuelve a correrlo: se puede correr varias veces sin perder nada.
