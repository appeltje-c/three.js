import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    host: true, // expose on the LAN so you can test on a phone
  },
});
