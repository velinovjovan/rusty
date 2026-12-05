import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      input: [
        "index.html",
        "00s/index.html",
        "10s/index.html",
        "20s/index.html",
        "30s/index.html",
        "70s/index.html",
        "80s/index.html",
        "90s/index.html",
      ],
    },
  },
});