import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  base: "./",
  plugins: [{
    name: "privacy-route",
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url?.match(/^\/privacy\/?(?:\?|$)/)) {
          request.url = request.url.replace(/^\/privacy\/?/, "/privacy.html");
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url?.match(/^\/privacy\/?(?:\?|$)/)) {
          request.url = request.url.replace(/^\/privacy\/?/, "/privacy.html");
        }
        next();
      });
    }
  }],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        privacy: fileURLToPath(new URL("./privacy.html", import.meta.url))
      }
    }
  }
});
