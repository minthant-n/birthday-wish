import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Wish media is served from Supabase Storage / local dev routes, so plain
      // <img> tags are used instead of next/image (which needs fixed remote hosts).
      "@next/next/no-img-element": "off",
      // Fonts (incl. Noto Sans/Serif Myanmar) are loaded from a Google Fonts
      // <link> in the root layout, matching the original site.
      "@next/next/no-page-custom-font": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
