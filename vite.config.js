import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
    resolve: {
        alias: {
            '@core': resolve(__dirname, 'src/core'),
            '@scenes': resolve(__dirname, 'src/scenes'),
            '@data': resolve(__dirname, 'public/data'),
        },
    },
    server: {
        port: 5173,
        open: true,
    },
    build: {
        outDir: 'dist',
        sourcemap: true,
    },
});
