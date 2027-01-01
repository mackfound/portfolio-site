import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://mdoyle.dev",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  // Everything ships as its own file, so the content security policy can refuse inline code.
  build: { inlineStylesheets: "never", assets: "assets/built" },
  vite: { build: { assetsInlineLimit: 0 } },
});
