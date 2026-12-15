// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://pf2xgzlj.com", // remplacé par le vrai domaine au déploiement
  output: "static",
  // CSS dans des fichiers externes : la CSP peut interdire tout style inline.
  build: { inlineStylesheets: "never", assets: "_assets" },
  devToolbar: { enabled: false },
});
