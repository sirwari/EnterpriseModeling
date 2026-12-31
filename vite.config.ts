import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5173, allowedHosts: [".ts.net"], proxy: { "/api": "http://127.0.0.1:8791" } },
  preview: { host: "127.0.0.1", port: 5173, allowedHosts: [".ts.net"], proxy: { "/api": "http://127.0.0.1:8791" } },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
