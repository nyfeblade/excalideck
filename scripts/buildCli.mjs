import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const entryPoint = path.join(repoRoot, "cli", "excalideck.ts");
const outfile = path.join(repoRoot, "cli", "excalideck.mjs");

const workspacePackages = [
  "common",
  "element",
  "history",
  "math",
  "sloppy",
  "fractional-indexing",
  "laser-pointer",
];

const resolveTsFile = (basePath) => {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
    path.join(basePath, "index.js"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) {
      return c;
    }
  }
  return null;
};

const excalidrawWorkspacePlugin = {
  name: "excalidraw-workspace-src",
  setup(buildApi) {
    const pattern = new RegExp(
      `^@excalidraw\\/(${workspacePackages.join("|")})(?:\\/(.*))?$`,
    );
    buildApi.onResolve({ filter: pattern }, (args) => {
      const match = args.path.match(pattern);
      if (!match) {
        return null;
      }
      const pkg = match[1];
      const sub = match[2];
      const pkgSrcDir = path.join(repoRoot, "packages", pkg, "src");
      const target = sub ? path.join(pkgSrcDir, sub) : pkgSrcDir;
      const resolved = resolveTsFile(target);
      if (resolved) {
        return { path: resolved };
      }
      return null;
    });
  },
};

await build({
  entryPoints: [entryPoint],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  sourcemap: false,
  logLevel: "info",
  plugins: [excalidrawWorkspacePlugin],
  banner: {
    js: [
      "#!/usr/bin/env node",
      'import { createRequire as __excalideckCreateRequire } from "node:module";',
      "const require = __excalideckCreateRequire(import.meta.url);",
    ].join("\n"),
  },
  define: {
    "import.meta.env": "{}",
  },
});

fs.chmodSync(outfile, 0o755);
console.log(`Built headless Excalideck CLI -> ${outfile}`);
