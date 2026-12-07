import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          environment: "node",
          include: ["tools/**/*.test.ts"],
          name: "tools",
        },
      },
      {
        test: {
          environment: "happy-dom",
          exclude: [...configDefaults.exclude, ".scratch/**", "tools/**"],
          include: ["**/*.test.{ts,tsx}"],
          name: "dom",
        },
      },
    ],
  },
});
