import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Относительные пути: сборка работает на GitHub Pages при любом имени репозитория.
  base: './',
  server: {
    port: 5173,
    open: false,
  },
});
