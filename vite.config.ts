import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// Served from https://<user>.github.io/duelo-laser/ on GitHub Pages.
declare const process: { env: Record<string, string | undefined> };
const base = process.env.BASE_PATH ?? '/duelo-laser/';

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'Duelo láser',
        short_name: 'Duelo láser',
        description: 'Láser tag con la cámara del celu.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'landscape',
        background_color: '#22104a',
        theme_color: '#22104a',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // the app shell is precached; the detector (wasm ~15 MB) and the model (~6 MB) are cached on first use
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        globIgnores: ['wasm/**', 'models/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/wasm/') || url.pathname.includes('/models/'),
            handler: 'CacheFirst',
            options: { cacheName: 'detector-v1', expiration: { maxEntries: 8 } }
          }
        ]
      }
    })
  ]
});
