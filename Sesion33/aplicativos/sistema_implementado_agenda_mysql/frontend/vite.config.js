import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// En desarrollo, Vite sirve la interfaz y reenvía /api al servidor Express.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
});
