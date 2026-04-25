import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";
import { defineConfig } from "eslint/config";

export default defineConfig([
  tseslint.configs.recommended,
  eslintConfigPrettier,
  {
    ignores: ["dist/"],
  },
]);
