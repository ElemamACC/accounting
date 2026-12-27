import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  test: { exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**"] },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'ElemamACC - المدرب المحاسبي التفاعلي',
        short_name: 'ElemamACC',
        description: 'منصة تدريب وتقييم ذاتي للمحاسبين وفق معايير IFRS 18',
        theme_color: '#0b1120',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: './',
        scope: './',
        lang: 'ar',
        dir: 'rtl',
        icons: [
          {
            src: './icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: './icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: './icon.svg',
            sizes: 'any',
            type: 'image/svg+xml'
          }
        ]
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,csv,json,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\/config\.json$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'config-cache-v1',
              networkTimeoutSeconds: 5
            }
          },
          {
            urlPattern: /\/content\/.*\.json$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'elemamacc-library-v1'
            }
          },
          {
            urlPattern: /\/library\/.*\.json$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'elemamacc-library-v1'
            }
          },
          {
            urlPattern: /\/catalog\.json$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'catalog-cache-v1',
              networkTimeoutSeconds: 5
            }
          }
        ]
      }
    })
  ]
});