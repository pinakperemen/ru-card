import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages 项目站点根路径：https://<user>.github.io/ru-card/
// 本地开发时 BASE 为空，路径保持 "/"，不影响本地调试。
const base = process.env.BASE || '/ru-card/';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    commonjsOptions: {
      // 数据文件体积很大，避免不必要的转换开销
      include: [/node_modules/],
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
