import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "noor-scholar-feeds",
    entrypoint,
    compatibilityDate: "2026-12-23",
    compatibilityFlags: ["nodejs_compat"],
    env: {
      AI: bindings.ai(),
    },
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
  },
});
