import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const base = process.env.BASE_PATH || '/adaptive-english/';
  return {
    base: mode === 'development' ? '/' : base,
    build: { outDir: 'dist', sourcemap: false },
    plugins: [
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg'],
        manifest: {
          name: 'Adaptive English Learning',
          short_name: 'AdaptiveEnglish',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#0f172a',
          theme_color: '#3b82f6',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,json}'],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.includes('/content/'),
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'content', expiration: { maxAgeSeconds: 60 * 60 * 24 * 30 } }
            }
          ]
        }
      })
    ]
  };
});