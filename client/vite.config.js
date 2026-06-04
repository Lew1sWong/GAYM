import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // dev: proxy API calls to the Express server on :3001
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
