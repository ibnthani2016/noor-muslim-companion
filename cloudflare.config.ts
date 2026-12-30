import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "noor",
    compatibilityDate: "2026-12-30",
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
  },
});
