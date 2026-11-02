import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // process.env is a member access, not a declared identifier, so `process` stays in the list.
      "id-denylist": ["error", "data", "info", "item", "obj", "tmp", "val", "result", "handle", "process", "manager", "helper", "util", "common", "misc"],
      "no-magic-numbers": ["error", { ignore: [-1, 0, 1, 2], ignoreArrayIndexes: true, ignoreDefaultValues: true }],
    },
  },
  {
    // Debt: R1 code and chart/seed geometry predate these rules; clean up per file, then drop it from this list.
    files: [
      "src/app/api/v1/auth/masuk/route.ts", "src/components/shell/MenuAkun.tsx", "src/components/stok/TabelStok.tsx",
      "src/db/seed/**", "src/lib/rumus/stok.ts", "src/server/auth/sesi.ts", "src/server/http.ts",
      "src/server/stok/**", "src/components/perkiraan/GrafikPerkiraan.tsx", // SVG pixel offsets
    ],
    rules: { "no-magic-numbers": "off" },
  },
  {
    // Debt (R1): identifiers data/item/obj still in use.
    files: ["src/app/api/v1/stok/route.ts", "src/components/shell/Sidebar.tsx", "src/server/http.ts", "src/server/redaksi.ts"],
    rules: { "id-denylist": "off" },
  },
  {
    // Tests and e2e repeat literal fixtures for clarity.
    files: ["**/*.test.ts", "**/*.test.tsx", "e2e/**", "test/**"],
    rules: { "no-magic-numbers": "off" },
  },
]);

export default eslintConfig;
