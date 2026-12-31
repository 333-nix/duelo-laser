# Changelog

## Sin publicar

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
