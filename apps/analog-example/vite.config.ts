/// <reference types="vitest" />

import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import nitro from '@analogjs/vite-plugin-nitro';
import { defineConfig } from 'vite';

import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  return {
    root: __dirname,
    cacheDir: `../../node_modules/.vite`,
    resolve: {
      tsconfigPaths: true,
    },

    ssr: {
      noExternal: [
        '@analogjs/trpc',
        '@trpc/server',
        '@analog-tools/auth',
        '@analog-tools/inject',
        '@analog-tools/logger',
        '@analog-tools/session',
      ],
    },

    build: {
      outDir: '../../dist/apps/analog-example/client',
      reportCompressedSize: true,
      target: ['es2020'],
      sourcemap: true,
    },
    server: {
      fs: {
        allow: ['.'],
      },
    },
    plugins: [
      tailwindcss(),

      analog(),
      angular(),
      nitro({
        alias: {
          '@analog-tools/auth': resolve(
            __dirname,
            '../../packages/auth/src/index.ts',
          ),
          '@analog-tools/auth/trpc': resolve(
            __dirname,
            '../../packages/auth-angular/src/trpc/index.ts',
          ),
          '@analog-tools/auth/angular': resolve(
            __dirname,
            '../../packages/auth-angular/src/index.ts',
          ),
          '@analog-tools/session': resolve(
            __dirname,
            '../../packages/session/src/index.ts',
          ),
          '@analog-tools/inject': resolve(
            __dirname,
            '../../packages/inject/src/index.ts',
          ),
          '@analog-tools/logger': resolve(
            __dirname,
            '../../packages/logger/src/index.ts',
          ),
        },
        routeRules: {
          '/': {
            prerender: false,
          },
        },
      }),
      nxReadySignal(),
    ],
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['**/*.spec.ts'],
      reporters: ['default'],
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
