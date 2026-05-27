import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' // Importiere das Tailwind Vite Plugin
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // Füge das Tailwind Vite Plugin hinzu
    VitePWA({
      // v1.9.0-alpha: manifest only, no service worker. We had a report that
      // first-time onboarding hung on slow networks; the SW was a plausible
      // confound (fetch interception + clientsClaim race with Firestore
      // long-polling). Disabling it isolates the variable. The manifest still
      // gets injected so iOS Add-to-Home-Screen + theme-color still work.
      registerType: 'autoUpdate',
      injectRegister: false,
      strategies: 'generateSW',
      // Keep the SW build artifact present (for future re-enable) but never
      // auto-register it on the page.
      includeAssets: [
        'favicon.svg',
        'car.png',
        'destroyers/*.png',
        'og-image.png',
      ],
      manifest: {
        name: 'Car Destroyer',
        short_name: 'CarDestroyer',
        description: 'Fast-paced arcade game — destroy cars, dodge bicycles, climb the weekly leaderboard.',
        theme_color: '#0F0F0F',
        background_color: '#0F0F0F',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/web-app-manifest-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/web-app-manifest-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/web-app-manifest-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/apple-touch-icon.png',
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // Avoid intercepting Firebase / Firestore traffic — only cache app shell
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__/, /firestore\.googleapis\.com/, /identitytoolkit\.googleapis\.com/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Don't precache the giant Firestore SDK chunks — let the browser cache them
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === self.location.origin && /\.(png|svg|webp|jpg|jpeg)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cd-images',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'cd-fonts' },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2015',
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor libraries
          'vendor-react': ['react', 'react-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          'vendor-ui': ['lucide-react'],
          
          
          // UI components chunk
          'ui-components': ['./src/components/UIComponents.jsx'],
          
          // Translation context
          'i18n': ['./src/i18n/TranslationContext.jsx']
        }
      }
    },
    // Optimize chunk size
    chunkSizeWarningLimit: 500,
    // Minify for better compression
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false, // Keep console logs for debugging
        drop_debugger: true,
        pure_funcs: [], // Don't remove console functions
      },
    },
    // Disable source maps for production
    sourcemap: false,
  },
  // Optimize dev server
  server: {
    hmr: {
      overlay: false,
    },
    // v2.2.x test harness: forward /api/* to deployed CFs so journey tests
    // driven by the local dev server exercise the real production auth
    // surface (the CFs aren't available locally without `firebase emulators`,
    // which would need argon2 native bindings on the spawned worker). Setting
    // cookieDomainRewrite=localhost rewrites Set-Cookie Domain attributes so
    // the __session cookie sticks to localhost during journey tests.
    proxy: {
      '/api': {
        target: 'https://cardestroyer.de',
        changeOrigin: true,
        secure: true,
        cookieDomainRewrite: 'localhost',
      },
    },
  },
  // Asset optimization
  assetsInlineLimit: 4096,
  // CSS optimization
  css: {
    devSourcemap: false,
  },
})
