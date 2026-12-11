import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // A API Spring (Api-Ritmo) escuta aqui (mude com VITE_API_TARGET). Mesma origem para o navegador, então o cookie do refresh token
      // funciona sem CORS. Em modo demonstração o MSW responde /api antes de a requisição sair.
      '/api': { target: process.env.VITE_API_TARGET ?? 'http://localhost:8080', changeOrigin: true },
    },
  },
});
