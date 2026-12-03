import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';

const root = process.cwd();

export default defineConfig({
    root,
    plugins: [vue()],
    publicDir: 'public',
    optimizeDeps: {
        esbuildOptions: {
            sourcemap: false
        }
    },
    css: {
        preprocessorOptions: {
            scss: {
                // Suppress deprecation warnings that come from Bootstrap/Bootswatch,
                // not from our own code. These are listed explicitly so new warnings
                // in our code are still visible.
                quietDeps: true,
                silenceDeprecations: ['color-functions', 'global-builtin', 'if-function', 'import']
            }
        }
    },
    build: {
        outDir: 'dist',
        rollupOptions: {
            input: resolve(root, 'index.html')
        }
    }
});