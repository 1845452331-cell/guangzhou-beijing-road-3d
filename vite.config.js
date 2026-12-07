import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const realRoot = fs.realpathSync(__dirname);

export default defineConfig({
  root: realRoot,
  base: './',
  cacheDir: path.join(realRoot, 'node_modules/.vite'),
  server: {
    port: 5173,
    host: true,
    strictPort: true
  },
  build: {
    outDir: path.join(realRoot, 'dist'),
    emptyOutDir: true
  }
});
