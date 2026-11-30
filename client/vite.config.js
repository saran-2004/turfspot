import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The frontend always calls RELATIVE urls like /api/auth/login.
// In development Vite forwards /api/* to the Express server, so the browser
// thinks frontend and API are the same site: the httpOnly login cookie just
// works and there are no CORS problems. (In production a Vercel rewrite will
// do the same job; see Step 7.)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The lazy-loaded 3D hero (Three.js) is ~950 KB before gzip (~250 KB gzipped).
    // It's in its own chunk and loads after the page, so the default 500 KB warning doesn't apply.
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
