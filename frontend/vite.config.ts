import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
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
