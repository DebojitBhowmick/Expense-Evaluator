import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, /api requests are forwarded to Django, so the browser
// sees one origin and CORS never gets in the way.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: process.env.DJANGO_URL || "http://127.0.0.1:8000", changeOrigin: true },
    },
  },
});
