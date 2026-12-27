import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'prompt',
            includeAssets: [
                'favicon.svg',
                'icons/icon-192x192.png',
                'icons/icon-512x512.png',
                'icons/icon-maskable-512x512.png',
            ],
            manifest: {
                id: '/',
                name: 'MERGE',
                short_name: 'MERGE',
                description: 'MERGE — Inclusive matchmaking Platform.',
                theme_color: '#FAFAFA',
                background_color: '#FFFFFF',
                display: 'standalone',
                scope: '/',
                start_url: '/',
                icons: [
                    {
                        src: '/icons/icon-192x192.png',
                        sizes: '192x192',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: '/icons/icon-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: '/icons/icon-maskable-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                ],
            },
            workbox: {
                cleanupOutdatedCaches: true,
                maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
                navigateFallbackDenylist: [/^\/api\//, /^\/socket\.io\//],
                runtimeCaching: [
                    {
                        urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
                        handler: 'NetworkOnly',
                    },
                    {
                        urlPattern: ({ url }) => url.pathname.startsWith('/socket.io/'),
                        handler: 'NetworkOnly',
                    },
                ],
            },
            devOptions: {
                enabled: true,
            },
        }),
    ],
    optimizeDeps: {
        exclude: ['@mediapipe/face_mesh', '@mediapipe/camera_utils'],
    },
    server: {
        host: true,
        port: 5173,
        // Allows any ngrok-free subdomain or pass true to allow all hosts
        allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev'],
        proxy: {
            // Proxy all HTTP API requests to NestJS
            '/api': {
                target: 'http://localhost:3110',
                changeOrigin: true,
            },
            // Proxy real-time WebSocket connections for the device handoff
            '/socket.io': {
                target: 'http://localhost:3110',
                ws: true,
                changeOrigin: true,
            },
        },
    },
});
