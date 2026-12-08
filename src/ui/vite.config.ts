import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { themableColorsPlugin } from "./src/themableColors";
export default defineConfig({
  // Every fixed colour in the stylesheet follows the active theme (see src/themableColors.ts).
  plugins: [themableColorsPlugin(), react()],
  base: "./",
  // WebView2 (Chromium) only: relative colours must reach the browser unchanged.
  build: { target: "es2022", cssTarget: "chrome130" },
  server: { host: "127.0.0.1" },
});
