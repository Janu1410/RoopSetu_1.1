import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createCatalogSyncPlugin } from '../shared/catalogSyncPlugin.js';

export default defineConfig({
  plugins: [
    react(),
    createCatalogSyncPlugin({
      catalogFile: path.resolve(__dirname, '../shared/catalog.json'),
      allowWrite: true,
    }),
  ],
  server: {
    port: 5174,
    strictPort: true,
    fs: {
      allow: ['..'],
    },
    proxy: {
      '/media': 'http://127.0.0.1:4001',
      '/uploads': 'http://127.0.0.1:4001',
      '/api/auth': 'http://127.0.0.1:4001',
      '/api/upload': 'http://127.0.0.1:4001',
      '/api/analytics': 'http://127.0.0.1:4001',
      '/api/products': 'http://127.0.0.1:4001',
    },
  },
});
