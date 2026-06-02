import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Vite proxy: gọi /api/* tới backend Go ở port 9090 (XAMPP Apache đang giữ 8080)
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:9090",
        changeOrigin: true,
        ws: true, // proxy cả WebSocket (/api/ws) qua port 5173
      },
    },
  },
});
