import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = resolve(root, 'public/catalog.json');
const configPath = resolve(root, 'public/config.json');
const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
const config = JSON.parse(await readFile(configPath, 'utf8'));
let changed = false;

for (const item of catalog.packages) {
  const filePath = resolve(root, 'public', item.path.replace(/^\.\//, ''));
  const bytes = await readFile(filePath);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (item.sha256 !== sha256 || item.sizeBytes !== bytes.byteLength) changed = true;
  item.sha256 = sha256;
  item.sizeBytes = bytes.byteLength;

  const configPackage = config.packs.find(
    (pack) => pack.id === item.id && pack.version === item.version
  );
  if (configPackage && (configPackage.estimatedBytes !== bytes.byteLength || configPackage.sha256 !== sha256)) {
    configPackage.estimatedBytes = bytes.byteLength;
    configPackage.sha256=sha256;
    changed = true;
  }
}

if (changed) {
  catalog.generatedAt = new Date().toISOString().slice(0, 10);
  await Promise.all([
    writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`),
    writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`)
  ]);
}