// Shared ESLint config for the packages in packages/*.
// The playground has its own eslint.config.js, which takes precedence there.
import js from "@eslint/js";
import tseslint from "@typescript-eslint/eslint-plugin";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["**/dist", "**/coverage", "**/node_modules"]),
  {
    files: ["packages/*/src/**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs["flat/recommended"],
      reactHooks.configs.flat.recommended,
    ],
    rules: {
      // Warn, don't fail: the existing components copy props into state
      // inside effects. Fixing that changes component behaviour, so it is
      // tracked as follow-up work rather than done in the lint setup.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);
