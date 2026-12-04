import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 產物是一個自包含的 dist/index.html（指令碼、樣式、圖片全內嵌），
// 雙擊本地檔案即可離線執行，也可以直接放到任意靜態網站上。
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: {
    target: 'es2017',
    cssTarget: 'chrome61',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: { port: 5188, strictPort: true },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
} as any);
