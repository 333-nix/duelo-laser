# Decisiones de producto y técnicas

Registro de lo que se decidió con el dueño del proyecto (diciembre 2026), para no volver a discutirlo.

## Juego

| Tema | Decisión |
|---|---|
| Idea | Láser tag con la cámara del celu: apuntar a otra persona y tocar para disparar. Sin violencia gráfica. |
| Recarga | 6 balas. Se recarga apuntando el celu al piso (inspirado en recargar apuntando fuera de pantalla en los arcades de pistola). También hay botón Recargar. |
| Duelo | Cuando los dos celus apuntan al piso ("enfundados") arranca sola la cuenta 3, 2, 1, ¡ya! y se levanta para disparar. Levantar o disparar desde el "3" hasta el ¡ya! es falta; antes del "3" no pasa nada. Cada paso de la cuenta lleva número gigante, destello de pantalla completa, sonido y vibración. Hasta el 31/12/2026 el ¡ya! caía en un momento al azar: se cambió porque en la primera partida real no se notaba cuándo era. Gana el menor tiempo de acierto; en el duelo cualquier zona cuenta. |
| Vibración | Solo Android: Safari de iPhone no deja vibrar desde la web. En iPhone la cuenta se nota por el destello y el sonido. |
| Skins del arma | Se eligen en el menú y quedan guardadas en el celu. Cambian solo colores (materiales, energía y rayo): misma forma, sonido y daño para todos. Ninguna usa rojo, porque el rojo avisa "le diste" y "sin balas". El rival no ve tu skin. Una skin nueva es una entrada en `src/core/skins.ts`. |
| Sonido y música | El juego se mezcla con la música que ya suena en el celu, como los juegos que usan `AVAudioSessionCategoryAmbient` en iPhone (`navigator.audioSession.type = 'ambient'`). A cambio, respeta la llave de silencio. Entre el 31/12/2026 y el 1/1/2027 usó `playback`, que suena siempre pero es exclusivo: pausaba Spotify. Además hay un botón de mute en el menú y en el juego; frena el motor de audio, no la vibración. |
| Zonas a la vista | Las zonas de impacto existen pero no se dibujan mientras se juega. Al terminar, el que definió con un disparo ve ese cuadro congelado con las zonas y la mira. Para depurar hay un interruptor en Configuración ("Ver zonas de impacto"). El cuadro queda en la memoria de ese celu: no se guarda ni se manda. Se evaluó mandárselo también al que pierde y el dueño lo descartó (1/1/2027): queda solo para el ganador. |
| Entrada del invitado | El link o el QR abren una invitación ("Facu te desafía") con un solo botón que lo deja en la arena, sin menú ni sala. Menos de un toque no se puede: el iPhone lo exige para pedir la cámara y el sensor. |
| Tutorial | Opcional, lo activa el que crea la sala (apagado por defecto). Enseña a apuntar, disparar y apuntar al piso; el host ve en qué paso está y el invitado lo puede saltear. Si el host quiere arrancar antes, la app le avisa y con un segundo toque arranca igual. |
| Vidas | 5 vidas, contadas en cuartos. |
| Zonas | Se detecta el esqueleto (MediaPipe Pose Landmarker lite) y no una caja: la caja era demasiado grande. Zonas: cabeza, pecho (centro del torso, "crítico"), resto del torso, brazos, piernas. |
| Tablas de daño | **Crítico** (por defecto): cabeza 1, pecho 1, resto del torso ½, brazos y piernas ¼. **Escalonado**: cabeza 1, torso ¾, brazos y piernas ¼. Se elige en Configuración; en sala manda la del host. Las piernas en "Crítico" (¼) las agregó Claude porque la idea original no las mencionaba. |
| Revisión de disparos ("VAR") | Si el cuadro del disparo falla, se miran 2 cuadros antes y 2 después; si en al menos 2 de esos 4 la mira estaba sobre alguien, cuenta. Empate de zonas → la de menos daño. En el duelo no se usan cuadros previos al ¡ya!. |
| Rendimiento | Por defecto cámara 1280×720 y detector ~11 veces por segundo (el dueño probó bajarlo y no le gustó). "Bajo consumo" es un interruptor en Configuración: 640×480 y ~4 por segundo. Siempre activos: el detector se frena con el celu apuntando al piso, la cámara se apaga si la página queda oculta y cada disparo se juzga con el cuadro de ese instante. |
| Pantalla | Pensado para horizontal. En la versión instalada abre a pantalla completa. Se revisó que no se pisen elementos en iPhone estándar (390×844) y SE. |

## Arquitectura

| Tema | Decisión |
|---|---|
| Plataforma | Empezó como página de Claude (artifact); se pasó a web app propia porque en iPhone la barra del visor no se podía sacar y el segundo jugador necesitaba cuenta de Claude. |
| Stack | Vite + TypeScript, un módulo por parte, sin framework de UI. |
| Hosting | GitHub Pages (repo público: el plan gratis no publica repos privados). |
| Red | Supabase Realtime: presence dice quién está y broadcast lleva el estado de cada jugador y los pings del reloj. Al principio el estado iba por presence, pero el plan gratis permite 5 cambios cada 30 s por celu y al pasarse cierra el canal (comprobado el 1/1/2027). |
| Jugadores | 2 por sala (hasta 6 conexiones, el resto mira). Con 3 o más el detector no sabe a quién le diste: haría falta identificar jugadores (color o marca). |
| Quién decide | Cada celu juzga sus disparos (cliente autoritativo). Validar en servidor solo tendría sentido con ranking competitivo. |
| Reloj | Los invitados estiman el desfase con el host por ping/pong (se queda la muestra de menor ida y vuelta). Cada celu publica si está listo (`rdy`) y, cuando están los dos, el host agenda el ¡ya! en su reloj. |
| Seguridad | Login anónimo, salas creadas por funciones del servidor, canales privados con políticas RLS. La clave publicable no es un secreto. |
| Persistencia | Nada más allá de salas y miembros (se borran al día). Login con Google queda para cuando haya ranking o historial; Apple solo si se paga Apple Developer (USD 99/año). |
| Tests | Unitarios sobre `src/core` (vitest), en cada push. Pruebas con navegador real, más adelante. |
