import {readFile, readdir, access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=[];
async function walk(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())await walk(file);else if(entry.name.endsWith('.md'))files.push(file);}}
await walk(path.join(root,'docs'));
for(const entry of await readdir(root))if(entry.endsWith('.md'))files.push(path.join(root,entry));
let checked=0;const failures=[];
for(const file of files){const body=await readFile(file,'utf8');for(const match of body.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){const target=match[1].split('#')[0];if(!target||/^(https?:|mailto:)/.test(target))continue;checked++;try{await access(path.resolve(path.dirname(file),decodeURIComponent(target)));}catch{failures.push({file:path.relative(root,file),target});}}}
console.log(JSON.stringify({documents:files.length,localLinks:checked,failures},null,2));
if(failures.length)process.exitCode=1;
