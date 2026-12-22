import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('../app/desktop', import.meta.url)) } },
  server: { proxy: { '/api': 'http://127.0.0.1:8012', '/media': 'http://127.0.0.1:8012' } },
});
