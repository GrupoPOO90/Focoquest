import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// O frontend chama /api/...; o Vite repassa para o backend na porta 3333.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3333',
    },
  },
});
