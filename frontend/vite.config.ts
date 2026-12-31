import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Let a phone on the same Wi-Fi open the local PWA while developing.
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  plugins: [
    vue(),

    VitePWA({
      registerType: 'autoUpdate',

      includeAssets: [
        'favicon.svg',
        'icons/pwa-192.png',
        'icons/pwa-512.png',
      ],

      manifest: {
        id: '/',
        name: 'GAF Executive Laundry',
        short_name: 'GAF Laundry',
        description:
          'Professional laundry and cleaning services. Quality care, convenience and reliability.',

        theme_color: '#14283f',
        background_color: '#ffffff',

        display: 'standalone',
        orientation: 'portrait',

        start_url: '/',

        icons: [
          {
            src: '/icons/pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        navigateFallback: '/index.html',

        runtimeCaching: [
          {
            urlPattern:
              /^https:\/\/images\.unsplash\.com\/.*/i,

            handler: 'CacheFirst',

            options: {
              cacheName: 'laundry-images',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
})
