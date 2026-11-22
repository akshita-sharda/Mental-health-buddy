import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// In development, forward /api to the Python site so the live companion can be tried locally.
// The Origin header is rewritten because the Python API only accepts same-origin changes.
const API = 'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': { target: API, changeOrigin: true, headers: { origin: API } } } },
  build: { rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], motion: ['framer-motion'], gsap: ['gsap'] } } } },
});
