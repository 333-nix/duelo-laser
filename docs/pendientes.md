# Pendientes

- [x] Primera partida real con dos celus en sala (31/12/2026).
- [ ] Probar en Chrome de Android y Chrome de iPhone (solo se probó Safari en iPhone).
- [ ] Ajustar umbrales de inclinación (`src/core/tilt.ts`) y tamaños de zonas (`src/core/zones.ts`) con lo que se vea jugando.
- [ ] Ver si el detector de esqueleto anda bien a distancia (es más exigente que el de cajas que había antes).
- [x] Tests de punta a punta con navegador (`npm run e2e`).
- [ ] Correr los tests de punta a punta también en GitHub.
- [ ] Menor: al arrancar Vidas, los disparos no cuentan hasta que cada celu ve entrar al otro (~0,1 s medido con Supabase; más con mala señal).
- [x] Entrada del invitado con un solo toque, por link o QR, y tutorial opcional.
- [ ] Limitar los intentos de `join_room` por sesión: hoy se pueden probar códigos al azar sin tope.
- [x] Elegir la skin del arma en el menú antes de entrar.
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

- [x] Cortar los pings del reloj una vez sincronizado: 8 muestras seguidas y después uno cada ~10 s.
- [ ] Mantener el proyecto de Supabase activo (se pausa tras 1 semana sin uso) o avisar en la app cuando la sala no conecta por eso.
- [ ] Opcional: apagar el proveedor Email en Supabase (no se usa).
