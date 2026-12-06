import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createCatalogSyncPlugin } from './shared/catalogSyncPlugin.js';

export default defineConfig({
  plugins: [
    react(),
    createCatalogSyncPlugin({
      catalogFile: path.resolve(__dirname, 'shared/catalog.json'),
      allowWrite: false,
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/media': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
      '/api/analytics': 'http://localhost:4000',
      '/api/share': 'http://localhost:4000',
    },
  },
});
