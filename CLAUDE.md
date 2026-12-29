# Notas para trabajar en este repo

- La lógica de juego va en `src/core/` como funciones o clases puras, con tests en `tests/`. Nada de DOM ni red ahí.
- Un modo de juego = una clase en `src/game/modes/` que extiende `BaseMode`. Los modos hablan con el juego solo a través de `ModeContext`.
- La red pasa por la interfaz `Room` (`src/net/room.ts`). El estado compartido es absoluto, nunca deltas.
- Antes de hacer push: `npm run typecheck && npm test && npm run build`.
- Textos de la interfaz en español rioplatense.
