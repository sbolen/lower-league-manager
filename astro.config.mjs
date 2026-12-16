// @ts-check
import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

// https://docs.astro.build/en/guides/integrations-guide/cloudflare/
export default defineConfig({
  adapter: cloudflare({
    // Avoid provisioning an Images binding for now; photos can be served as
    // static assets or optimized at build time until runtime transforms are needed.
    imageService: "passthrough",
  }),
  output: "server",
  // Admin sessions are stored in D1, so Astro's KV-backed session store is disabled.
  session: false,
});
