import { defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "www",
    compatibilityDate: "2026-12-07",
    domains: ["www.gensobunya.net"],
    previewUrls: true,
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page"
    }
  }
})
