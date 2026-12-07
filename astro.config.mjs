import { defineConfig } from "astro/config";

// SITE_URL / BASE_PATH come from the deploy workflow; both are optional.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || "/",
  trailingSlash: "ignore",
});
