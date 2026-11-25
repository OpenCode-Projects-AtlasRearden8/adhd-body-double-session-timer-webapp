import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist");
const entries = [
  "index.html",
  "styles.css",
  "manifest.webmanifest",
  "sw.js",
  "assets",
  "src",
  "LICENSE",
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const entry of entries) {
  await cp(path.join(root, entry), path.join(dist, entry), {
    recursive: true,
  });
}

console.log(`Built static app in ${path.relative(process.cwd(), dist) || "."}`);
