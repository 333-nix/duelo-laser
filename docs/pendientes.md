# Pendientes

- [ ] Primera partida real con dos celus en sala (Supabase Realtime con canales privados todavía no se probó entre dos dispositivos).
- [ ] Probar en Chrome de Android y Chrome de iPhone (solo se probó Safari en iPhone).
- [ ] Ajustar umbrales de inclinación (`src/core/tilt.ts`) y tamaños de zonas (`src/core/zones.ts`) con lo que se vea jugando.
- [ ] Ver si el detector de esqueleto anda bien a distancia (es más exigente que el de cajas que había antes).
- [ ] Tests de punta a punta con navegador (por ejemplo Playwright con cámara falsa y `?red=local`).
- [ ] Más adelante: identificar jugadores para salas de 3+, ranking con login de Google.

## Cambio de dirección (antes de repartir el juego)

Pasar el repo a una organización gratis de GitHub, para que la dirección no lleve el usuario personal. Falta elegir el nombre.

- [ ] Crear la organización (la crea el dueño, desde GitHub) y transferirle el repo.
- [ ] Darle acceso a la app de Claude en la organización.
- [ ] Revisar que GitHub Pages siga activo con "GitHub Actions" como origen y publicar de nuevo.
- [ ] Si el repo cambia de nombre, cambiar `base` en `vite.config.ts`.
- [ ] Actualizar la dirección en `CLAUDE.md` y `docs/`, y el remoto en cada copia local (`git remote set-url`).
- [ ] Reinstalar la app en los celus que ya la tenían: el apodo y la configuración guardados no pasan a la dirección nueva.

## Escalabilidad (backlog)

- [ ] Cortar los pings del reloj una vez sincronizado (por ejemplo, 5 muestras buenas y después uno cada 10 s). Hoy van cada 0,8 s toda la partida y son la mayor parte de los mensajes de tiempo real: recortarlos multiplicaría las partidas por mes que entran en el plan gratis de Supabase. Ver `docs/limites.md`.
- [ ] Mantener el proyecto de Supabase activo (se pausa tras 1 semana sin uso) o avisar en la app cuando la sala no conecta por eso.
- [ ] Opcional: apagar el proveedor Email en Supabase (no se usa).
