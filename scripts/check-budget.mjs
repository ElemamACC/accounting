import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve('dist');
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const initialAssets = [
  ...[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]),
  ...[...html.matchAll(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"/g)].map(
    (match) => match[1]
  )
];

const assets = [...new Set(initialAssets)];
const sizes = await Promise.all(
  assets.map(async (asset) => ({
    asset,
    bytes: (await stat(resolve(root, asset.replace(/^\.\//, '')))).size
  }))
);
const totalBytes = sizes.reduce((sum, item) => sum + item.bytes, 0);
const limitBytes = 150 * 1024;
console.log(`Initial JavaScript + CSS: ${totalBytes} / ${limitBytes} bytes`);
for (const item of sizes) console.log(`${item.bytes} bytes  ${item.asset}`);

if (totalBytes > limitBytes) {
  console.error('Initial bundle exceeds the 150 KB uncompressed budget.');
  process.exitCode = 1;
}
