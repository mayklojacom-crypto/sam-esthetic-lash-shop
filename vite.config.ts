import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync } from "node:fs";
import { buildPreviews } from "./scripts/product-previews.mjs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "127.0.0.1",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), {
    name: "product-share-pages",
    apply: "build",
    async writeBundle(options) {
      if (options.dir) await buildPreviews(options.dir, mode);
    },
  }, {
    name: "publish-cep-distances",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "frete-cep.json",
        source: readFileSync(path.resolve(__dirname, "supabase/functions/local-route-freight/cep.json")) });
    },
  }],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
