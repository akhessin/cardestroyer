import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' // Importiere das Tailwind Vite Plugin

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // Füge das Tailwind Vite Plugin hinzu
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
          
          // Audio system chunk (large component)
          'audio-system': ['./src/audio/AudioManager.js'],
          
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
  },
  // Asset optimization
  assetsInlineLimit: 4096,
  // CSS optimization
  css: {
    devSourcemap: false,
  },
})
