# Límites de los planes gratis

Datos tomados el 29/12/2026 de las páginas oficiales. "Uso actual" es lo medido ese día; "rinde para" son estimaciones, no mediciones.

## GitHub Pages (GitHub Free, repositorio público)

| Recurso | Límite | Uso actual | Rinde para |
|---|---|---|---|
| Tamaño del sitio publicado | 1 GB | ~21 MB (detector 15 MB + modelo 6 MB) | sobra |
| Tamaño del repositorio | 1 GB recomendado | ~6 MB | sobra |
| Tráfico | 100 GB/mes (límite blando) | — | ~4.700 instalaciones nuevas por mes (cada celu baja ~21 MB una vez y después usa su caché) |
| Publicaciones | 10 por hora (no aplica con GitHub Actions) | 1 por push | sin límite práctico |
| Tiempo de publicación | 10 minutos | ~1 minuto | sobra |
| GitHub Actions | gratis en repos públicos | typecheck + tests + build por push | sin costo |

Condiciones: no para negocios, tiendas, SaaS ni para manejar contraseñas o tarjetas. Pages desde repo privado requiere GitHub Pro, Team o Enterprise.

## Supabase (plan Free)

| Recurso | Límite | Uso actual | Rinde para |
|---|---|---|---|
| Base de datos | 500 MB por proyecto | 11 MB (casi todo del sistema) | sobra: solo guardamos salas y miembros, que se borran al día |
| Usuarios activos | 50.000 por mes (no aclara si cuentan los anónimos) | 1 sesión anónima | sobra |
| Conexiones en tiempo real | 200 a la vez | 0 | ~100 partidas de 2 jugadores en simultáneo |
| Mensajes en tiempo real | 2 millones por mes | — | ~1.600 partidas de 10 minutos por mes (estimado ~1.200 mensajes por partida: el estado se repite cada 3 s y los pings se espacian al sincronizar) |
| Cambios de presence | 5 cada 30 s por celu, 10 campos por objeto | 1 al entrar, 2 campos | al pasarse se cierra el canal: por eso el estado va por broadcast |
| Tamaño de un mensaje | 256 KB | menos de 1 KB | sobra |
| Tráfico de salida | 5 GB + 5 GB en caché | mínimo | sobra |
| Edge Functions | 500.000 invocaciones | 0 (no usamos) | — |
| Almacenamiento de archivos | 1 GB | 0 (no usamos) | — |
| Proyectos activos | 2 | 1 (duelo-laser) | queda 1 libre |
| Inactividad | se pausa tras 1 semana sin uso | — | hay que reactivarlo desde el panel |

Al pasarse de un límite en el plan Free, la página de precios no detalla qué pasa; solo muestra cargos extra en planes pagos. El uso real se ve en el panel de Supabase, en Usage.

Fuentes:
- https://supabase.com/pricing
- https://supabase.com/docs/guides/realtime/limits (consultado el 1/1/2027)
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
