# Entornos

| Entorno | Dónde | Para qué |
|---|---|---|
| **dev** | Página de Claude "Duelo láser (dev)" | Prototipo original en un solo archivo, para probar ideas rápido. Sus salas usan la sala de Claude (los jugadores necesitan cuenta de Claude e invitación). No comparte código con este repo: una idea que funcione ahí hay que pasarla a mano. |
| **local** | `npm run dev` (http://localhost:5173/duelo-laser/) | Desarrollo con Claude Code. `?red=local` prueba salas entre pestañas sin Supabase. |
| **QA** | https://333-nix.github.io/duelo-laser/ | Versión alfa que se prueba con celus reales. Se publica sola en cada push a `main`. |

La versión y el entorno se ven en el menú y en la línea de diagnóstico de Configuración, así cualquier reporte de bug dice de qué build viene.

Versionado: cada publicación que cambia la app suma uno (`1.0.0-alpha.1`, `1.0.0-alpha.2`…) en `package.json`, con su entrada en `CHANGELOG.md`. GitHub controla las dos cosas en el pull request y crea el tag `v<versión>` al publicar.
