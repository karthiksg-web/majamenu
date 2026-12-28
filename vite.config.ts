import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['images/logo-circle.png', 'images/logo-mark.png', 'images/pwa-192.png', 'images/pwa-512.png'],
      manifest: {
        name: 'Maja Menu — Digital QR Menu Platform',
        short_name: 'Maja Menu',
        description: 'Your menu. One scan away. Free QR digital menu platform for restaurants, cafés, bakeries, hotels, and food businesses.',
        theme_color: '#2B2A7B',
        background_color: '#F8FAFC',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/app',
        scope: '/',
        icons: [
          {
            src: '/images/pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/images/pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Owner Dashboard',
            short_name: 'Dashboard',
            url: '/app',
            icons: [{ src: '/images/pwa-192.png', sizes: '192x192' }],
          },
          {
            name: 'Manage Menus',
            short_name: 'Menus',
            url: '/app/menus',
            icons: [{ src: '/images/pwa-192.png', sizes: '192x192' }],
          },
          {
            name: 'Staff Portal',
            short_name: 'Staff',
            url: '/staff',
            icons: [{ src: '/images/pwa-192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/firebasestorage\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'firebase-images',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 14,
              },
            },
          },
        ],
        navigateFallback: '/index.html',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 550,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/storage'],
          charts: ['recharts'],
          pdf: ['jspdf', 'qrcode.react'],
          dnd: ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
