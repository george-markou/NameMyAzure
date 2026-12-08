import { defineConfig } from "astro/config";

// SITE_URL / BASE_PATH override the public URL and base path; both are optional.
export default defineConfig({
  site: process.env.SITE_URL || "https://www.namemyazure.com",
  base: process.env.BASE_PATH || "/",
  trailingSlash: "ignore",
});
