import process from 'node:process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || 'https://github.com/LinuSundaresan/ReadingTrackerFrontend',
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'react-redux',
      '@reduxjs/toolkit',
      '@tanstack/react-query',
      'antd',
      'lucide-react',
      'konva',
      'react-konva',
      'recharts',
      'socket.io-client',
    ],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
      },
      '/socket.io': {
        target: proxyTarget,
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('antd') || id.includes('@ant-design')) {
            return 'vendor-antd';
          }
          if (id.includes('rc-')) {
            return 'vendor-rc';
          }
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'vendor-recharts';
          }
          if (id.includes('konva') || id.includes('react-konva')) {
            return 'vendor-konva';
          }
          if (
            id.includes('react-router') ||
            id.includes('@tanstack/react-query') ||
            id.includes('@reduxjs/toolkit') ||
            id.includes('react-redux')
          ) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    pool: 'threads',
    setupFiles: './src/test/setup.js',
    fileParallelism: false,
    testTimeout: 60000,
  },
});
