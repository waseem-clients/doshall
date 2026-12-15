import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig({
  // For R2 incremental caching later, see https://opennext.js.org/cloudflare/caching
});
config.buildCommand = "npm run build:next";

export default config;
