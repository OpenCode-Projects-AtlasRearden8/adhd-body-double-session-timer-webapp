import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFile(path.join(root, file), "utf8");

test("all element ids used by the app exist in the document", async () => {
  const [html, app] = await Promise.all([read("index.html"), read("src/app.js")]);
  const usedIds = [
    ...app.matchAll(/byId\("([a-z0-9-]+)"\)/g),
  ].map((match) => match[1]);
  const documentIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(
    (match) => match[1],
  );
  const uniqueDocumentIds = new Set(documentIds);

  assert.ok(usedIds.length > 30);
  for (const id of usedIds) {
    assert.ok(uniqueDocumentIds.has(id), `Missing #${id} in index.html`);
  }
});

test("the document has no duplicate ids", async () => {
  const html = await read("index.html");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test("ARIA references point to existing elements", async () => {
  const html = await read("index.html");
  const ids = new Set(
    [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]),
  );
  const references = [
    ...html.matchAll(/\b(?:aria-labelledby|aria-describedby)="([^"]+)"/g),
  ].flatMap((match) => match[1].split(/\s+/));

  assert.ok(references.length > 10);
  for (const reference of references) {
    assert.ok(ids.has(reference), `Missing ARIA target #${reference}`);
  }
});

test("HTML and CSS do not load external resources", async () => {
  const [html, css] = await Promise.all([read("index.html"), read("styles.css")]);
  const externalAttribute =
    /\b(?:src|href)\s*=\s*["'](?:(?:https?:)?\/\/|data:text\/html)/i;
  const externalCss = /(?:@import\s+url\(|url\(\s*["']?(?:https?:)?\/\/)/i;

  assert.doesNotMatch(html, externalAttribute);
  assert.doesNotMatch(css, externalCss);
  assert.match(html, /Content-Security-Policy/);
});

test("JavaScript uses only local module imports", async () => {
  const srcEntries = await readdir(path.join(root, "src"));
  const jsFiles = srcEntries.filter((entry) => entry.endsWith(".js"));

  for (const file of jsFiles) {
    const source = await read(path.join("src", file));
    assert.doesNotMatch(
      source,
      /\b(?:import|importScripts)\s*\(?[^;\n]*["'](?:https?:)?\/\//,
      `${file} contains a remote import`,
    );
    assert.doesNotMatch(
      source,
      /\bfetch\(\s*["'](?:https?:)?\/\//,
      `${file} fetches a remote URL`,
    );
  }
});

test("the app ships without external dependencies", async () => {
  const packageJson = JSON.parse(await read("package.json"));
  assert.equal(packageJson.private, true);
  assert.equal(packageJson.license, "MIT");
  assert.equal(packageJson.type, "module");
  assert.deepEqual(packageJson.dependencies || {}, {});
  assert.deepEqual(packageJson.devDependencies || {}, {});
  assert.ok(packageJson.scripts.test);
  assert.ok(packageJson.scripts.build);
});

test("the service worker app shell exists", async () => {
  const serviceWorker = await read("sw.js");
  const shellPaths = [...serviceWorker.matchAll(/"\.\/([^"]*)"/g)]
    .map((match) => match[1])
    .filter(Boolean);

  assert.ok(shellPaths.includes("index.html"));
  assert.ok(shellPaths.includes("src/app.js"));

  for (const shellPath of shellPaths) {
    assert.ok(
      existsSync(path.join(root, shellPath)),
      `Service worker references missing ${shellPath}`,
    );
  }
});

test("the manifest and service worker stay local and refresh cached assets", async () => {
  const [manifestSource, serviceWorker] = await Promise.all([
    read("manifest.webmanifest"),
    read("sw.js"),
  ]);
  const manifest = JSON.parse(manifestSource);

  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  for (const icon of manifest.icons) {
    assert.match(icon.src, /^\.\//);
    assert.ok(
      existsSync(path.join(root, icon.src)),
      `Manifest references missing ${icon.src}`,
    );
  }

  assert.doesNotMatch(serviceWorker, /https?:\/\//i);
  assert.match(serviceWorker, /url\.origin !== self\.location\.origin/);
  assert.match(serviceWorker, /request\.mode === "navigate"/);
  assert.match(serviceWorker, /fetch\(request\)/);
});

test("the MIT license carries the required copyright line", async () => {
  const license = await read("LICENSE");
  assert.ok(
    license
      .split(/\r?\n/)
      .includes("Copyright (c) 2026 Asdale Dynamics, LLC"),
  );
  assert.match(license, /Permission is hereby granted, free of charge/);
});

test("the README credits Asdale Dynamics, LLC", async () => {
  const readme = await read("README.md");
  assert.match(readme, /Asdale Dynamics, LLC/);
  assert.match(readme, /local-first/i);
});

test("no GitHub Actions workflows are present", () => {
  assert.equal(existsSync(path.join(root, ".github", "workflows")), false);
});
