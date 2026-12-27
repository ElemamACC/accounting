import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = resolve('dist');
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const entryScripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(
  (match) => match[1]
);
const initialStylesheets = [
  ...html.matchAll(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"/g)
].map((match) => match[1]);

const visited = new Set();
const filesToCheck = [];

for (const script of entryScripts) {
  filesToCheck.push(resolve(root, script.replace(/^\.\//, '')));
}
for (const sheet of initialStylesheets) {
  filesToCheck.push(resolve(root, sheet.replace(/^\.\//, '')));
}

const sizes = await Promise.all(
  filesToCheck.map(async (path) => {
    const content = await readFile(path);
    const gzippedBytes = gzipSync(content).length;
    return {
      asset: `./${path.slice(root.length + 1).replace(/\\/g, '/')}`,
      bytes: gzippedBytes
    };
  })
);

const totalGzipBytes = sizes.reduce((sum, item) => sum + item.bytes, 0);
const limitBytes = 150 * 1024;
console.log(`Initial JavaScript + CSS (gzipped): ${totalGzipBytes} / ${limitBytes} bytes`);
for (const item of sizes) {
  console.log(`${item.bytes} bytes (gzipped)  ${item.asset}`);
}

if (totalGzipBytes > limitBytes) {
  console.error('Initial bundle exceeds the 150 KB gzip budget.');
  process.exitCode = 1;
}
