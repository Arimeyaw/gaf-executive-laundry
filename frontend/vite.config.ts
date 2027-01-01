import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Let a phone on the same Wi-Fi open the local PWA while developing.
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '^/(auth|users|addresses|dashboard|laundry|customer|payments|catalog|admin|business|uploads)(/|$)': {
        target: 'http://127.0.0.1:3000',
        // Several Vue pages share prefixes with API routes (for example
        // /customer/dashboard and /customer/orders). Keep browser document
        // navigations in Vite so history fallback can serve the SPA; Axios
        // requests advertise JSON and continue through the API proxy.
        bypass(request) {
          if (
            request.method === 'GET' &&
            request.headers.accept?.includes('text/html')
          ) {
            return request.url
          }
        },
        // Preserve the browser host so uploaded image URLs are served back
        // through Vite on the same LAN origin and port as the app.
        changeOrigin: false,
        configure(proxy) {
          proxy.on('proxyReq', (proxyRequest, request) => {
            proxyRequest.setHeader('x-forwarded-host', request.headers.host || 'localhost:5173')
            proxyRequest.setHeader('x-forwarded-proto', request.headers['x-forwarded-proto'] || 'http')
          })
        },
      },
    },
  },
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
