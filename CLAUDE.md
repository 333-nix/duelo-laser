# Duelo láser — guía para Claude Code

Juego de láser tag con la cámara del celu, como web app instalable (PWA). Producción: https://facunievas.github.io/duelo-laser/
Contexto de producto y decisiones con historia: `docs/decisiones.md`. Pendientes: `docs/pendientes.md`. Entornos (dev, local, QA): `docs/entornos.md`. Límites de los planes gratis: `docs/limites.md`.
Versión actual: 1.0.0-alpha, entorno QA. Al cambiar de versión, actualizar `package.json`, `CHANGELOG.md` y crear el tag `vX.Y.Z`.

## Cómo está armado

- `src/core/` — lógica pura (zonas, daño, duelo, revisión de disparos, reloj, inclinación, arma). Sin DOM ni red. Todo lo de acá lleva tests en `tests/`.
- `src/platform/` — cámara, sensores de movimiento, detector (MediaPipe Pose), sonido, pantalla completa.
- `src/net/` — la interfaz `Room` y sus implementaciones: `supabaseRoom.ts` (producción) y `localRoom.ts` (BroadcastChannel, para probar con dos pestañas y `?red=local`).
- `src/game/` — `game.ts` (loop y juez del disparo), `roomSession.ts` (rival, reloj y reglas del host) y `modes/` (una clase por modo, extienden `BaseMode` y solo usan `ModeContext`).
- `src/ui/` — DOM, HUD, overlay en canvas, menú de configuración. `src/main.ts` conecta todo.
- `supabase/migrations/` — esquema y políticas de acceso ya aplicados al proyecto de Supabase.

## Reglas de trabajo

- Lógica nueva → `src/core/` como función o clase pura, con test. Un modo nuevo → una clase en `src/game/modes/`.
- El estado que se comparte por la red es absoluto (totales), nunca deltas: un mensaje perdido se corrige con el siguiente.
- Cada celu juzga sus propios disparos. En el duelo cada uno mide su reacción desde su propio "¡ya!" y publica solo el número.
- Antes de cada commit: `npm run typecheck && npm test && npm run build`.
- Textos de interfaz en español rioplatense, sin violencia gráfica (estilo láser tag).
- No subir claves secretas. La clave de `.env.production` es la publicable de Supabase y está bien que sea pública.
- No cambiar los valores por defecto de rendimiento (1280×720, detector cada 90 ms ≈ 11/s): el dueño los pidió así. El bajo consumo es opcional, desde Configuración.

## Comandos

```bash
npm install
npm run dev        # http://localhost:5173/duelo-laser/  (agregar ?red=local&debug para probar salas sin Supabase)
npm test           # vitest sobre src/core
npm run build      # copia el wasm de MediaPipe a public/wasm, typecheck y build
```

Cada push a `main` corre typecheck, tests y build en GitHub Actions y publica en GitHub Pages (`.github/workflows/deploy.yml`).

## Supabase

- Proyecto `duelo-laser`, ref `qcvvkbaqezauszdbxzer`, región sa-east-1, plan gratis.
- Auth: solo sesiones anónimas (`signInAnonymously`). En el panel: "Allow anonymous sign-ins" activado; Realtime "Allow public access" desactivado.
- Salas: `create_room()` y `join_room(code)` (security definer). Las tablas `rooms` y `room_members` no se leen ni escriben directo.
- Canales `duelo-<código>`, privados: políticas sobre `realtime.messages` (broadcast y presence) solo para miembros.
- Un cambio de esquema = un archivo nuevo en `supabase/migrations/` **y** aplicarlo al proyecto (Supabase CLI `supabase db push`, o el conector de Supabase). Editar un archivo viejo no cambia nada en el servidor.

## Probar en el celu

- iPhone: Safari → Compartir → Agregar a inicio (así abre sin barras y en horizontal). Android: Chrome → Instalar app.
- La cámara y los sensores piden permiso la primera vez. En el juego, el engranaje muestra resolución, GPU/CPU, detecciones por segundo, sensor y reloj.
