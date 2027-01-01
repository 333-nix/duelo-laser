# Changelog

## 1.0.0-alpha.1 — 2027-01-01 (QA)

Reúne lo publicado desde el 30/12/2026, que salió con la versión sin actualizar.

- Skins del arma: cinco para elegir en el menú (Plasma, Hielo, Faraón, Ácido y Neón). El menú muestra el arma elegida y dispara una prueba al cambiarla.
- El juego ya no corta la música que esté sonando en el iPhone: se mezcla con ella y respeta la llave de silencio.
- Botón para silenciar el juego, en el menú y durante la partida. Queda guardado.
- Corregido: la sala se cortaba al acumular más de 5 cambios en 30 segundos (por ejemplo, varios aciertos seguidos en Vidas) y el rival desaparecía. Si el canal se cierra, ahora se vuelve a conectar solo.
- Entrar a una sala es un solo toque: el link y el QR nuevos abren una invitación con un único botón.
- Tutorial opcional para quien entra, que activa el que crea la sala.
- Dibujo animado de cómo apuntar al piso, en el duelo y en el tutorial.
- Duelo: cuando los dos apuntan al piso arranca la cuenta 3, 2, 1, ¡ya!, con número gigante, destello, sonido y vibración (en Android). Reemplaza al ¡ya! en un momento al azar.
- Las zonas de impacto ya no se ven mientras se juega. Al terminar, el que definió ve el cuadro de ese disparo. Interruptor "Ver zonas de impacto" en Configuración para depurar.
- Arma nueva: bláster alienígena en primera persona, inclinado hacia la mira. Las celdas de energía muestran las balas y se apaga en rojo cuando no quedan.

## 1.0.0-alpha — 2026-12-29 (QA)

Primera versión publicada como web app propia, en el entorno QA (GitHub Pages).

- Modos: práctica, duelo de práctica, sala con vidas por zona del cuerpo y duelo de desenfunde entre dos celus.
- Detección de esqueleto con MediaPipe Pose (cabeza, pecho, torso, brazos, piernas) y dos tablas de daño.
- Revisión de disparos fallados con 2 cuadros antes y 2 después.
- Recarga apuntando al piso; duelo con el celu enfundado hasta el "¡ya!".
- Salas por Supabase Realtime con login anónimo y canales privados.
- Instalable (PWA): pantalla completa y horizontal desde el inicio; el detector queda guardado en el celu.
- Bajo consumo y tabla de daño en Configuración; línea de diagnóstico con la versión.
