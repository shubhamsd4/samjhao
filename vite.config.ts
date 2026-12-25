import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ cacheDir: process.env.VITE_CACHE, plugins: [react()], build: { chunkSizeWarningLimit: 1500 } });
