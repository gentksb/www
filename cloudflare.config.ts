import { defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "www",
    compatibilityDate: "2026-12-07",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page"
    }
  }
})
