import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import security from "eslint-plugin-security";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  security.configs.recommended,
  {
    rules: {
      // Code quality
      eqeqeq: ["error", "always"],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-debugger": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-var": "error",
      "prefer-const": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      // Accessibility: next's config enables a subset; make the important ones errors.
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-is-valid": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/aria-proptypes": "error",
      "jsx-a11y/aria-role": "error",
      "jsx-a11y/aria-unsupported-elements": "error",
      "jsx-a11y/role-has-required-aria-props": "error",
      "jsx-a11y/role-supports-aria-props": "error",
      // Security: dynamic object keys are common in safe code; keep as a warning to review.
      "security/detect-object-injection": "warn",
    },
  },
  {
    // Game rules and screens look up data by typed ids and attribute names defined in code, never by
    // text a visitor types. Imported saves are checked by a schema first (src/game/state.ts).
    files: ["src/game/**/*.ts", "src/components/**/*.{ts,tsx}"],
    rules: { "security/detect-object-injection": "off" },
  },
  {
    // Tests may build objects dynamically and use looser patterns.
    files: ["**/*.test.{ts,tsx}", "e2e/**/*.ts"],
    rules: { "security/detect-object-injection": "off" },
  },
  {
    // Command-line scripts may print to the console and read paths they compute.
    files: ["scripts/**/*.mjs"],
    rules: { "no-console": "off", "security/detect-non-literal-fs-filename": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    ".lighthouseci/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
