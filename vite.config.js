import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  publicDir: "public",
  optimizeDeps: {
    exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
  },
});
