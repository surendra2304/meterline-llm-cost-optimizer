import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "node:url";
import path from "node:path";

// eslint-config-next 15.3 ships legacy (eslintrc-style) configs, so the
// flat-config import path does not resolve under ESM. FlatCompat bridges
// them. If a future eslint-config-next ships real flat configs, this file
// should switch to the documented `defineConfig` form.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];

export default eslintConfig;
