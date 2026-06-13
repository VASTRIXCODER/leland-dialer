import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // This is a copy-heavy app (a sales-call playbook); literal quotes and
      // apostrophes in JSX prose read fine and don't need HTML entities.
      "react/no-unescaped-entities": "off",
      // The React-Compiler rules below misfire on intentional client-only
      // patterns this app relies on: a live "dialing window" clock, and
      // dashboards/appointments filtered against the current time inside
      // useMemo. Every page is gated behind localStorage hydration, so these
      // reads only happen on the client. We keep the rest of react-hooks on.
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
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
