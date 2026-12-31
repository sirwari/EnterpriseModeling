import { buildSnapshot } from "./src/aster/snapshot.ts";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react(), {
    name: "aster-snapshot",
    configureServer(server) {
      let snapshot: string | undefined;
      server.middlewares.use("/aster.json", (_req, res) => {
        snapshot ??= JSON.stringify(buildSnapshot());
        res.setHeader("Content-Type", "application/json");
        res.end(snapshot);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "aster.json", source: JSON.stringify(buildSnapshot()) });
    },
  }],
  server: { host: "127.0.0.1", port: 5173, allowedHosts: [".ts.net"], proxy: { "/api": "http://127.0.0.1:8791" } },
  preview: { host: "127.0.0.1", port: 5173, allowedHosts: [".ts.net"], proxy: { "/api": "http://127.0.0.1:8791" } },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
