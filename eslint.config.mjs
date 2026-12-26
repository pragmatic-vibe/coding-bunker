import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    // R3F intentionally mutates Three.js objects inside useFrame; React Compiler
    // immutability rules apply to React state, not the imperative scene graph.
    files: ["src/scene/**/*.tsx"],
    rules: { "react-hooks/immutability": "off" },
  },
  {
    // Initializing from the device clock in an effect prevents SSR hydration drift.
    files: ["src/app/page.tsx"],
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
  globalIgnores(["out/**", ".next/**", "next-env.d.ts"]),
]);
