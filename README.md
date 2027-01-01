# Duelo láser

Láser tag con la cámara del celu. Apuntás a otra persona, tocás la pantalla para disparar y apuntás el celu al piso para recargar.

- **Práctica:** tiro libre, con daño según la zona del cuerpo.
- **Duelo de práctica:** mide cuánto tardás en desenfundar y acertar.
- **Sala:** uno la crea y el otro entra escaneando un QR, con un link o con un código de 4 letras, y con un solo toque. Modo **Vidas** (5 vidas, daño por zona) o **Duelo** (gana el primero que acierta después del "¡ya!").

Se instala como app: en iPhone, Compartir → Agregar a inicio; en Android, el menú de Chrome → Instalar app. Instalada se abre a pantalla completa y en horizontal.

## Arquitectura

```
src/
  config.ts            constantes de juego (vidas, balas, tiempos)
  core/                lógica pura, sin DOM ni red (es lo que tiene tests)
    geometry.ts        puntos, polígonos, mapeo cámara ↔ pantalla
    zones.ts           esqueleto de MediaPipe → zonas: cabeza, pecho, torso, brazos, piernas
    damage.ts          tablas de daño (crítico / escalonado) y vidas en cuartos
    review.ts          revisión de disparos: 2 cuadros antes y 2 después
    duel.ts            reglas del duelo: esperar a los dos apuntando al piso, 3-2-1-¡ya!, resultado
    clock.ts           sincronización de reloj por ping/pong (estilo NTP)
    tilt.ts            "¿está apuntando al piso?" con histéresis
    weapon.ts          balas y recarga
    invite.ts          link de invitación
    skins.ts           colores de cada skin del arma
    tutorial.ts        pasos del tutorial
  platform/            acceso al dispositivo
    camera.ts  motion.ts  detector.ts (MediaPipe pose)  sfx.ts  device.ts
  net/                 salas
    room.ts            interfaz Room + estado que comparte cada jugador
    roster.ts          quién está y el último estado de cada uno
    supabaseRoom.ts    Supabase Realtime (presence: quién está; broadcast: el estado)
    localRoom.ts       BroadcastChannel, para probar con dos pestañas (?red=local)
  game/
    game.ts            loop, juez del disparo, cambio de modo
    roomSession.ts     rival, reloj del host, reglas del host
    modes/             practice, tutorial, localDuel, pvp, roomDuel (una clase por modo)
  ui/                  dom, banner, hud, overlay (canvas), settings (engranaje)
  main.ts              arma todo y conecta los botones
tests/                 vitest sobre core/
```

Decisiones:

- **Cada celu juzga sus propios disparos** y publica el resultado. En el duelo cada uno mide su reacción desde su propio "¡ya!" y solo manda el número, así que la demora de la red no decide quién gana.
- **Estado absoluto por broadcast:** cada jugador publica el daño total que hizo y sus vidas; si un mensaje se pierde, el siguiente lo corrige (se repite cada 3 segundos).
- **El host manda:** elige el modo, la tabla de daño y la hora del "¡ya!". Los invitados sincronizan el reloj con él.
- **2 jugadores por sala.** La red ya acepta más, pero con 3 o más el detector no sabe a quién le diste: haría falta identificar a cada jugador (color o marca).
- **Casi nada persistente:** solo se guarda qué códigos de sala existen y quién entró, y se borran al día.

## Seguridad

- Cada celu inicia una **sesión anónima** de Supabase (sin mail ni contraseña).
- Las salas se crean y se unen con dos funciones (`create_room`, `join_room`); las tablas no se pueden leer ni escribir directo.
- Los canales de tiempo real son **privados**: las reglas sobre `realtime.messages` solo dejan escuchar, mandar y compartir presencia a quienes entraron a esa sala. Ver `supabase/migrations/`.
- Máximo 6 celus por sala y 20 salas por hora por sesión.
- La clave en `.env.production` es la publicable: está hecha para ir en el navegador. La clave secreta nunca está en el código.

En el panel de Supabase hay que tener **Allow anonymous sign-ins** activado y, en Realtime Settings, **Allow public access** desactivado para que solo funcionen los canales privados.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173/duelo-laser/
npm test
npm run build
```

Para probar la sala sin Supabase, abrí dos pestañas con `?red=local` (cualquier código funciona). Agregá `&debug` para tener `window.__game` en la consola.

La clave de Supabase en `.env.production` es la publicable: está pensada para ir en el navegador.

Cada push a `main` corre typecheck, tests y build, y publica en GitHub Pages.

## Créditos

Detección de pose: [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Apache 2.0, ver `public/models/LICENSE-mediapipe.txt`).
