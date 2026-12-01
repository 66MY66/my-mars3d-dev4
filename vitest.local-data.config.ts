import { defineConfig } from "vitest/config"
import unitConfig from "./vitest.config"

export default defineConfig({
  ...unitConfig,
  test: {
    ...unitConfig.test,
    include: ["src/widgets/basic/thematic-workbench/local-cartography-assets.integration.test.ts"],
    exclude: [],
    coverage: { enabled: false }
  }
})
