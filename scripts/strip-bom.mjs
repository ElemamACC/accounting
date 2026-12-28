import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const EXTS = new Set(['.json', '.ts', '.js', '.html', '.css', '.md']);
const DIRS = ['public', 'src', 'tests', 'scripts'];
let cleanedCount = 0;

function cleanFile(filePath) {
  const buf = readFileSync(filePath);
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    writeFileSync(filePath, buf.subarray(3));
    cleanedCount++;
    console.log(`[BOM Stripped] ${filePath}`);
  }
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (EXTS.has(extname(full))) cleanFile(full);
  }
}

cleanFile('index.html');
cleanFile('package.json');
for (const d of DIRS) {
  try { walk(d); } catch {}
}
if (cleanedCount > 0) console.log(`Cleaned UTF-8 BOM from ${cleanedCount} file(s).`);