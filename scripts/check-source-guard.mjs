import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
let errors=[];
function scan(dir){for(const f of fs.readdirSync(dir)){const p=path.join(dir,f);if(fs.statSync(p).isDirectory())scan(p);else if(/\.(ts|js|css|html)$/.test(p)&&!p.includes('generated')&&!p.endsWith('.d.ts')){
 const s=fs.readFileSync(p,'utf8');
 if(/\bon(?:click|error)\s*=\s*["']/.test(s)||/transition\s*:\s*all\b/.test(s)||/\broot\.innerHTML\s*=\s*['"]['"]/.test(s))errors.push(p+': forbidden pattern');
 if(p.endsWith('.ts')){const sf=ts.createSourceFile(p,s,ts.ScriptTarget.Latest,true);for(const d of sf.parseDiagnostics)errors.push(p+': '+ts.flattenDiagnosticMessageText(d.messageText,' '));}
}}}
scan('src');scan('public');if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('Source guard passed');
