# Pendientes

- [x] Primera partida real con dos celus en sala (31/12/2026).
- [ ] Probar en Chrome de Android y Chrome de iPhone (solo se probó Safari en iPhone).
- [ ] Ajustar umbrales de inclinación (`src/core/tilt.ts`) y tamaños de zonas (`src/core/zones.ts`) con lo que se vea jugando.
- [ ] Ver si el detector de esqueleto anda bien a distancia (es más exigente que el de cajas que había antes).
- [ ] Tests de punta a punta con navegador (por ejemplo Playwright con cámara falsa y `?red=local`).
- [ ] Entrada del invitado: hoy no es intuitiva. Hay tres propuestas (un solo toque, QR, paso a paso); falta que el dueño elija.
- [ ] Elegir la skin del arma en el menú antes de entrar (el modelo está en `src/core/blaster.ts` y los colores en `src/ui/blaster.ts`).
- [ ] Más adelante: identificar jugadores para salas de 3+, ranking con login de Google.

## Cambio de dirección (antes de repartir el juego)

El repo pasó de la cuenta personal a la organización `333-nix` el 30/12/2026. Dirección nueva: https://333-nix.github.io/duelo-laser/

- [x] Crear la organización y transferirle el repo.
- [x] Darle acceso a la app de Claude en la organización.
- [x] Actualizar la dirección en `CLAUDE.md` y `docs/`.
- [x] Confirmar que GitHub Pages publica en la dirección nueva.
- [ ] Actualizar el remoto en cada copia local: `git remote set-url origin https://github.com/333-nix/duelo-laser.git`.
- [ ] Reinstalar la app en los celus que ya la tenían: el apodo y la configuración guardados no pasan a la dirección nueva.

## Escalabilidad (backlog)

- [ ] Cortar los pings del reloj una vez sincronizado (por ejemplo, 5 muestras buenas y después uno cada 10 s). Hoy van cada 0,8 s toda la partida y son la mayor parte de los mensajes de tiempo real: recortarlos multiplicaría las partidas por mes que entran en el plan gratis de Supabase. Ver `docs/limites.md`.
- [ ] Mantener el proyecto de Supabase activo (se pausa tras 1 semana sin uso) o avisar en la app cuando la sala no conecta por eso.
- [ ] Opcional: apagar el proveedor Email en Supabase (no se usa).
