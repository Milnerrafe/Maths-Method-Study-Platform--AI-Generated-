import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/icon.svg', 'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png',
        'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-1024.png', 'icons/icon-2000.png',
        'images/hero-study.svg', 'images/hero-study.png', 'images/units/unit-1.svg', 'images/units/unit-1.png',
        'images/units/unit-2.svg', 'images/units/unit-2.png', 'images/units/unit-3.svg', 'images/units/unit-3.png',
        'images/units/unit-4.svg', 'images/units/unit-4.png',
        'widgets/progress-template.json', 'widgets/quick-actions-template.json', 'offline-queue.js',
      ],
      manifest: {
        name: 'Study Maths — Mathematics Methods ATAR',
        short_name: 'Study Maths',
        description: 'Work through every SCSA Mathematics Methods ATAR syllabus dot point.',
        theme_color: '#0f62fe',
        background_color: '#f4f4f4',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        id: '/',
        lang: 'en',
        dir: 'ltr',
        orientation: 'any',
        categories: ['education', 'productivity'],
        shortcuts: [
          {
            name: 'Continue learning',
            short_name: 'Continue',
            url: '/continue',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Browse Year 11',
            short_name: 'Year 11',
            url: '/curriculum?year=11',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Browse Year 12',
            short_name: 'Year 12',
            url: '/curriculum?year=12',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Search lessons',
            short_name: 'Search',
            url: '/search',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
        widgets: [
          {
            name: 'Study progress',
            short_name: 'Progress',
            description: 'Your Maths Methods progress and next lesson.',
            tag: 'study-progress',
            template: 'study-progress-template',
            ms_ac_template: '/widgets/progress-template.json',
            data: '/api/widgets/progress',
            type: 'application/json',
            auth: true,
            update: 300,
            multiple: false,
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Study quick actions',
            short_name: 'Quick actions',
            description: 'Continue learning, browse a year, or search lessons.',
            tag: 'study-quick-actions',
            template: 'study-quick-actions-template',
            ms_ac_template: '/widgets/quick-actions-template.json',
            data: '/api/widgets/quick-actions',
            type: 'application/json',
            auth: false,
            update: 300,
            multiple: false,
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
        edge_side_panel: { preferred_width: 480 },
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/icon-2000.png', sizes: '2000x2000', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        importScripts: ['/sw-custom.js'],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: { cacheName: 'study-maths-images', expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 } },
          },
        ],
      },
    }),
  ],
  server: {
    proxy: { '/api': 'http://127.0.0.1:5055' },
  },
  build: { outDir: 'dist' },
});
