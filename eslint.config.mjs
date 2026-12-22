import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const config = [
  { ignores: [".next/**", ".vercel/**", "out/**", "build/**", ".pnpm-store/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  // Node test harnesses intentionally use CommonJS module objects.
  {files:["tests/**/*.cjs","scripts/*.cjs"],rules:{"@typescript-eslint/no-require-imports":"off","@next/next/no-assign-module-variable":"off"}},
];

export default config;
