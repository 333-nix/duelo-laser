Quiero un modo de juego nuevo: $ARGUMENTS

Seguí la arquitectura del repo: reglas puras en `src/core/` con tests, una clase en `src/game/modes/` que extienda `BaseMode` y use solo `ModeContext`, y los botones en `index.html` + `src/main.ts`. Si el modo usa red, el estado compartido va en `PlayerState` (`src/net/room.ts`) y es absoluto. Terminá corriendo /verificar.
