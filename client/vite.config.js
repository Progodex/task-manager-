import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, /api is proxied to the local server so there's no CORS to fight.
// In production (Vercel), set VITE_API_URL to your EC2 URL and the client
// calls it directly. See client/.env.example.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
});
