import {readFileSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const manifest=JSON.parse(readFileSync('dist/.vite/manifest.json','utf8'));
const visited=new Set(),assets=new Set();
function visit(key){if(visited.has(key)||!manifest[key])return;visited.add(key);const c=manifest[key];if(/\.(js|css)$/.test(c.file))assets.add(c.file);for(const x of c.css??[])assets.add(x);for(const x of c.imports??[])visit(x);}
for(const [key,c] of Object.entries(manifest))if(c.isEntry||/(?:src\/ui\/app.ts|src\/ui\/views\/homeView.ts|src\/ui\/components\/welcomeTour.ts)$/.test(key))visit(key);
const size=x=>gzipSync(readFileSync('dist/'+x)).length;
const initial=Array.from(assets).reduce((n,x)=>n+size(x),0);
const all=new Set(Object.values(manifest).flatMap(c=>[c.file].concat(c.css??[])).filter(x=>/\.(js|css)$/.test(x)));
console.log('Startup gzip: '+initial+' / 153600 bytes; all chunks gzip: '+Array.from(all).reduce((n,x)=>n+size(x),0));
for(const file of assets)console.log(size(file)+' '+file);
if(initial>153600)process.exitCode=1;
