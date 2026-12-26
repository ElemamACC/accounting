import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve('dist');
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const toAssetPath = (asset) => resolve(root, asset.replace(/^\.\//, ''));
const entryScripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(
  (match) => match[1]
);
const initialStylesheets = [
  ...html.matchAll(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"/g)
].map((match) => match[1]);
const visited = new Set();
const pending = entryScripts.map((asset) => ({ asset, includeDynamicImports: true }));

for (const asset of initialStylesheets) {
  pending.push({ asset, includeDynamicImports: false });
}

while (pending.length > 0) {
  const { asset, includeDynamicImports } = pending.pop();
  const path = toAssetPath(asset);
  if (visited.has(path)) continue;
  visited.add(path);
  const source = await readFile(path, 'utf8');
  const references = [];

  if (asset.endsWith('.js')) {
    for (const match of source.matchAll(/\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']/g)) {
      references.push(match[1] ?? match[2]);
    }
    if (includeDynamicImports) {
      for (const match of source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) {
        references.push(match[1]);
      }
    }
  } else if (asset.endsWith('.css')) {
    for (const match of source.matchAll(/@import\s+(?:url\()?["']?([^"')]+)["']?\)?/g)) {
      references.push(match[1]);
    }
  }

  for (const reference of references) {
    if (reference.startsWith('.') && /\.(?:js|css)$/.test(reference)) {
      const currentDirectory = asset.slice(0, asset.lastIndexOf('/') + 1);
      pending.push({
        asset: resolve(root, currentDirectory, reference).slice(root.length + 1),
        includeDynamicImports: false
      });
    }
  }
}

const sizes = await Promise.all(
  [...visited].map(async (path) => ({
    asset: `./${path.slice(root.length + 1)}`,
    bytes: (await stat(path)).size
  }))
);
const totalBytes = sizes.reduce((sum, item) => sum + item.bytes, 0);
const limitBytes = 150 * 1024;
console.log(`Initial JavaScript + CSS (including startup imports): ${totalBytes} / ${limitBytes} bytes`);
for (const item of sizes.filter((item) => /\.(?:js|css)$/.test(item.asset))) {
  console.log(`${item.bytes} bytes  ${item.asset}`);
}

if (totalBytes > limitBytes) {
  console.error('Initial bundle exceeds the 150 KB uncompressed budget.');
  process.exitCode = 1;
}
