import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg', 'icon-192.png', 'icon-512.png', 'robots.txt'],
      manifest: {
        id: '/accounting/',
        name: 'ElemamACC | المدرب المحاسبي التفاعلي',
        short_name: 'ElemamACC',
        description: 'منصة تدريب وتقييم ذاتي تفاعلية للمحاسبين باللغتين العربية والإنجليزية وفق معايير IFRS 18 و IAS 7.',
        lang: 'ar',
        dir: 'rtl',
        start_url: './index.html',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f7f6f2',
        theme_color: '#0f766e',
        categories: ['education', 'finance', 'business'],
        icons: [
          {
            src: './icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: './icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: './icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        screenshots: [
          {
            src: './screenshot-wide.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'ElemamACC Desktop Dashboard'
          },
          {
            src: './screenshot-mobile.png',
            sizes: '540x960',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'ElemamACC Mobile Interface'
          }
        ]
      },
      workbox: {
        cacheId: 'elemamacc-v3-9',
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\.json$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'elemamacc-dynamic-json',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          }
        ]
      }
    })
  ]
});
