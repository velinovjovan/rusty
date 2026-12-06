import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      input: [
        "index.html",
        "stats/index.html",
        "duel/index.html",
        "decade/00s/index.html",
        "decade/10s/index.html",
        "decade/20s/index.html",
        "decade/30s/index.html",
        "decade/70s/index.html",
        "decade/80s/index.html",
        "decade/90s/index.html",
      ],
    },
  },
});