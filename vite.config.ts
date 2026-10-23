import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Tauri așteaptă un port fix în dev (vezi src-tauri/tauri.conf.json -> build.devUrl)
const host = process.env.TAURI_DEV_HOST;
const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM);
// `npm run build:web` — build static pentru nginx, fără ținta de WebView Tauri
const isWebDeploy = process.env.VITE_DEPLOY === 'web';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  // Demo-ul stă pe domeniul propriu (quertydemo.duckdns.org), nu într-un subpath.
  base: '/',
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  build: {
    target: isTauri
      ? process.env.TAURI_ENV_PLATFORM === 'windows'
        ? 'chrome105'
        : 'safari15'
      : 'es2022',
    minify: isTauri ? !process.env.TAURI_ENV_DEBUG : true,
    sourcemap: isTauri ? !!process.env.TAURI_ENV_DEBUG : false,
    cssMinify: true,
    chunkSizeWarningLimit: isWebDeploy || !isTauri ? 600 : 1500,
    // Graficele se încarcă după primul cadru. Fără preload, testul de tastare nu așteaptă recharts.
    ...(isWebDeploy
      ? {
          modulePreload: {
            resolveDependencies(_filename: string, deps: string[]) {
              return deps.filter(
                (dep) => !dep.includes('charts') && !dep.includes('History') && !dep.includes('Results'),
              );
            },
          },
        }
      : {}),
    rollupOptions: isWebDeploy
      ? {
          output: {
            manualChunks(id) {
              if (
                id.includes('node_modules') &&
                (id.includes('/recharts/') ||
                  id.includes('/d3-') ||
                  id.includes('/victory-vendor/') ||
                  id.includes('/internmap/') ||
                  id.includes('/decimal.js-light/'))
              ) {
                return 'charts';
              }
            },
          },
        }
      : undefined,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
