import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages отдаёт сайт по пути /logicflow-studio/, а не из корня
  // домена — Vite должен класть бандл именно туда.
  // Локальный dev-сервер работает из корня, поэтому база ставится
  // только для production-сборки.
  base: process.env.NODE_ENV === 'production' ? '/logicflow-studio/' : '/',
  server: {
    port: 5173,
    open: false,
  },
});
