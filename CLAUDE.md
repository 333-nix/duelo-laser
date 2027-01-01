# Duelo láser — guía para Claude Code

Juego de láser tag con la cámara del celu, como web app instalable (PWA). Producción: https://333-nix.github.io/duelo-laser/
Contexto de producto y decisiones con historia: `docs/decisiones.md`. Pendientes: `docs/pendientes.md`. Entornos (dev, local, QA): `docs/entornos.md`. Límites de los planes gratis: `docs/limites.md`.
Entorno QA. La versión está en `package.json` y se ve en el menú. **Cada PR que cambia la app la sube** (`1.0.0-alpha.1` → `1.0.0-alpha.2`) con `npm version <nueva> --no-git-tag-version`, y agrega su entrada `## <versión> — <fecha> (QA)` en `CHANGELOG.md`. El PR falla si falta alguna de las dos (`scripts/check-version.mjs`). El tag `v<versión>` lo crea el deploy.

## Arquitectura

- `src/config.ts` — constantes de juego (vidas, balas, tiempos del duelo, revisión, cámara). Los ajustes van acá, no sueltos en los módulos.
- `src/core/` — lógica pura (zonas, daño, duelo, revisión de disparos, reloj, inclinación, arma). Sin DOM ni red. Todo lo de acá lleva tests en `tests/`.
- `src/platform/` — cámara, sensores de movimiento, detector (MediaPipe Pose), sonido, pantalla completa.
- `src/net/` — la interfaz `Room` y sus implementaciones: `supabaseRoom.ts` (producción) y `localRoom.ts` (BroadcastChannel, para probar con dos pestañas y `?red=local`).
- `src/game/` — `game.ts` (loop y juez del disparo), `roomSession.ts` (rival, reloj y reglas del host) y `modes/` (una clase por modo, extienden `BaseMode` y solo usan `ModeContext`).
- `src/ui/` — DOM, HUD, overlay en canvas, menú de configuración. `src/main.ts` conecta todo.
- `supabase/migrations/` — esquema y políticas de acceso ya aplicados al proyecto de Supabase.

### Cómo se conecta

- **Disparo:** `main.ts` → `Game.fire()` → `mode.trigger()` (¿puede disparar?) → gasta bala → detecta en ese cuadro → `bestZone()`. Si acierta, `mode.hit()`; si falla, `ShotReview` mira los cuadros vecinos y puede confirmar después. Una revisión que termina cuando ya cambió el modo se descarta.
- **Sala:** `RoomProvider` crea o une y devuelve un `Room`; `RoomSession` lo envuelve. Presence dice solo quién está (nombre y si es host). El estado (`PlayerState` en `src/net/room.ts`) viaja entero y numerado por broadcast, igual que los ping/pong del reloj; `Roster` junta las dos cosas.
- **No volver a mandar estado por presence:** el plan gratis permite 5 `track()` cada 30 s por celu y 10 campos por objeto; al pasarse, Supabase cierra el canal y el rival desaparece. Pasó en la primera versión.
- **Entrada del invitado:** el link o QR (`src/core/invite.ts`) abre la pantalla `#invite`, con un solo botón. `Game.prepare()` pide los permisos dentro del toque y recién después se conecta. El invitado nunca ve la sala (`#lobby`), que es solo del host.
- **Tutorial:** si el host lo activa (`teach`), el invitado pasa una vez por `TutorialMode`; su paso viaja en `tut`.
- **Partida:** el host arranca con `Game.hostStart()` y publica un id de partida (`g`); el invitado lo ve en `Game.followHost()` y crea el mismo modo. Lo que venga con otro id se ignora.
- **Tiempo:** todo usa `performance.now()`, también el "¡ya!" del host. No mezclar con `Date.now()`: son relojes distintos.
- **Cuadro que definió:** los modos que devuelven `replays` guardan en memoria el cuadro de cada disparo (`src/platform/frames.ts`) y al terminar lo muestra `src/ui/replay.ts`. No se guarda ni se manda por la red.
- **Daño:** en cuartos de vida, siempre enteros (`QUARTERS_PER_LIFE`).

## Reglas de trabajo

- Lógica nueva → `src/core/` como función o clase pura, con test. Un modo nuevo → una clase en `src/game/modes/`.
- El estado que se comparte por la red es absoluto (totales), nunca deltas: un mensaje perdido se corrige con el siguiente.
- Cada celu juzga sus propios disparos. En el duelo cada uno mide su reacción desde su propio "¡ya!" y publica solo el número.
- Antes de cada commit: `npm run typecheck && npm test && npm run build`.
- Textos de interfaz en español rioplatense, sin violencia gráfica (estilo láser tag).
- No subir claves secretas. La clave de `.env.production` es la publicable de Supabase y está bien que sea pública.
- No cambiar los valores por defecto de rendimiento (1280×720, detector cada 90 ms ≈ 11/s): el dueño los pidió así. El bajo consumo es opcional, desde Configuración.

## Comandos y tests

```bash
npm ci             # Node 22, igual que CI
npm run dev        # http://localhost:5173/duelo-laser/
npm run typecheck
npm test           # vitest, una pasada, en Node (sin DOM)
npx vitest run tests/duel.test.ts   # un solo archivo
npx vitest         # modo watch
npm run e2e        # en el navegador; levanta el server solo (~20 s). La primera vez: npx playwright install chromium
E2E_SUPABASE=1 npm run e2e      # salas por el Supabase real (gasta cuota): correrlo al tocar src/net/
E2E_URL=https://333-nix.github.io/duelo-laser/ npm run e2e   # contra la versión publicada
npm run build      # copia el wasm de MediaPipe a public/wasm, typecheck y build en dist/
npm run preview    # sirve dist/ para probar el build con service worker
```

- Los tests de `tests/` cubren `src/core/`. Los de `e2e/` prueban el juego entero en Chromium con dos celus simulados (`e2e/phone.ts`: sensor, vibración y un detector que siempre ve a alguien en la mira): QR, invitación, tutorial, duelo, Vidas, mute y skins. Correrlos al tocar UI, modos o red; no corren en GitHub.
- No cubren la cámara ni el detector reales, ni lo propio de iPhone (audio, permisos): eso va en un celu.
- Salas sin Supabase: dos pestañas del mismo navegador con `?red=local&debug`. `debug` expone `window.__game`. En local cualquier código sirve.
- **Sin `?red=local`, `npm run dev` usa el Supabase de producción:** `.env.development` apunta al mismo proyecto que `.env.production`.
- Slash commands: `/verificar`, `/modo-nuevo`, `/migracion` (en `.claude/commands/`).

## Publicar

- Publicar = que el cambio llegue a `main`. `.github/workflows/deploy.yml` corre typecheck, tests y build, y si pasa publica `dist/` en GitHub Pages. En un pull request corre solo la verificación.
- Para republicar sin cambios: correr el workflow "Test and deploy" a mano sobre `main`. Para volver atrás: `git revert` y push a `main`.
- Las migraciones de Supabase **no** se aplican con el deploy. Aplicarlas antes de publicar el código que las necesita, y que sigan andando con la versión ya publicada.
- El sitio vive en `/duelo-laser/` (`base` en `vite.config.ts`, se cambia con `BASE_PATH`). Para archivos de `public/` usar `import.meta.env.BASE_URL`, no rutas que empiecen con `/`.
- Al actualizar `@mediapipe/tasks-vision` o el modelo, cambiar `cacheName: 'detector-v1'` en `vite.config.ts`: esos archivos no llevan hash y se guardan como CacheFirst, así que los celus ya instalados seguirían con los viejos.

## Supabase

- Proyecto `duelo-laser`, ref `qcvvkbaqezauszdbxzer`, región sa-east-1, plan gratis.
- Auth: solo sesiones anónimas (`signInAnonymously`). En el panel: "Allow anonymous sign-ins" activado; Realtime "Allow public access" desactivado.
- Salas: `create_room()` y `join_room(code)` (security definer). Las tablas `rooms` y `room_members` no se escriben directo; lo único que se puede leer son las membresías propias, y las políticas de Realtime dependen de ese permiso.
- Canales `duelo-<código>`, privados: políticas sobre `realtime.messages` (broadcast y presence) solo para miembros.
- Un cambio de esquema = un archivo nuevo en `supabase/migrations/` **y** aplicarlo al proyecto (Supabase CLI `supabase db push`, o el conector de Supabase). Editar un archivo viejo no cambia nada en el servidor.
- **Ojo con `supabase db push`:** la migración inicial figura en el servidor como `20261229165939` y el archivo local se llama `20261229170000`. La CLI compara por ese número, así que hay que emparejarlos antes del primer push. Si se aplica por el conector, nombrar el archivo con la versión que quede registrada. Tampoco hay `supabase/config.toml`: la CLI necesita `supabase init` y `supabase link` primero.
- Los avisos de seguridad sobre `create_room`/`join_room` (security definer), el acceso anónimo y `rooms` sin políticas son esperables por este diseño. Cualquier otro hay que mirarlo.

## Probar en el celu

- La cámara y los sensores exigen HTTPS (o `localhost`): abrir la IP de la compu por `http://` desde el celu no sirve. Lo directo es probar en QA.
- iPhone: Safari → Compartir → Agregar a inicio (así abre sin barras y en horizontal). Android: Chrome → Instalar app.
- La cámara y los sensores piden permiso la primera vez. En el juego, el engranaje muestra resolución, GPU/CPU, detecciones por segundo, sensor y reloj.
