/**
 * Minimal resolver so Node can run the TypeScript sources directly in tests:
 * maps the app's `@/` alias to `src/` and lets extensionless relative imports
 * (the convention Next.js uses) resolve to their `.ts`/`.tsx` file.
 */
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXTS = [".ts", ".tsx", ".mts"];

const isFile = (file) => {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
};

const withExtension = (base) => [base, ...EXTS.map((ext) => `${base}${ext}`), ...EXTS.map((ext) => path.join(base, `index${ext}`))].find(isFile);

export async function resolve(specifier, context, nextResolve) {
  let base = null;
  if (specifier.startsWith("@/")) base = path.join(ROOT, "src", specifier.slice(2));
  else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    base = fileURLToPath(new URL(specifier, context.parentURL));
  }
  if (!base) return nextResolve(specifier, context);

  const file = withExtension(base);
  if (!file) return nextResolve(specifier, context);
  return { url: pathToFileURL(file).href, shortCircuit: true };
}
