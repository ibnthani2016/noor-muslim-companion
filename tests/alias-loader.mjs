import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT_DIR = process.cwd();

function tryResolveCandidate(basePath) {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.mts`,
    `${basePath}.js`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.js"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const targetBase = path.join(ROOT_DIR, "src", specifier.slice(2));
    const found = tryResolveCandidate(targetBase);
    if (found) {
      return {
        url: found,
        format: found.endsWith(".ts") || found.endsWith(".mts") ? "module-typescript" : undefined,
        shortCircuit: true,
      };
    }
  }

  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const targetBase = path.resolve(parentDir, specifier);
    const found = tryResolveCandidate(targetBase);
    if (found) {
      return {
        url: found,
        format: found.endsWith(".ts") || found.endsWith(".mts") ? "module-typescript" : undefined,
        shortCircuit: true,
      };
    }
  }

  return nextResolve(specifier, context);
}
