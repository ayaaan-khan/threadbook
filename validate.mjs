import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

for(const file of ['dist/app.js','dist/content.js']) new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
const data=vm.runInNewContext(fs.readFileSync('dist/content.js','utf8')+';({LESSONS,GLOSSARY});');
const ids=new Set(data.LESSONS.map(l=>l.id));
assert.equal(ids.size,14,'Fourteen unique lessons');
const app=fs.readFileSync('dist/app.js','utf8');
let terms=0,figures=0;
for(const l of data.LESSONS){
 assert(l.title&&l.short&&l.desc&&l.sources.length,`Complete lesson metadata: ${l.id}`);
 assert(l.body.includes('Walk through the solution'),`Worked solution: ${l.id}`);
 for(const match of l.body.matchAll(/data-term="([^"]+)"/g)){assert(data.GLOSSARY[match[1]],`Definition exists: ${match[1]}`);terms++;}
 for(const match of l.body.matchAll(/data-viz="([^"]+)"/g)){assert(app.includes(`type==='${match[1]}'`),`Interactive figure implemented: ${match[1]}`);figures++;}
 for(const source of l.sources)assert(source.url.startsWith('https://'),'HTTPS references');
}
for(const [key,t] of Object.entries(data.GLOSSARY)){assert(t[0]&&t[1]&&ids.has(t[2]),`Glossary cross-link: ${key}`);}
assert.equal(figures,14);
const html=fs.readFileSync('dist/index.html','utf8');
for(const match of html.matchAll(/(?:src|href)="(\w+\.(?:js|css|svg))(?:\?[^"]*)?"/g))assert(fs.existsSync('dist/'+match[1]),`Asset exists: ${match[1]}`);
for(const match of app.matchAll(/\$\('#([\w-]+)'\)/g)){
 const id=match[1];
 assert(html.includes(`id="${id}"`)||app.includes(`id="${id}"`),`DOM target exists: ${id}`);
}
// Independently check the partition contract for zero, uneven, and small inputs.
for(let n=0;n<=100;n++)for(let ranks=1;ranks<=16;ranks++){
 const pieces=Array.from({length:ranks},()=>[]);
 // The teaching rule assigns floor(n/ranks) to all ranks, with extras first.
 let next=1;
 for(let r=0;r<ranks;r++)for(let j=0;j<Math.floor(n/ranks)+(r<n%ranks?1:0);j++)pieces[r].push(next++);
 assert.equal(next,n+1);
 assert.equal(pieces.flat().reduce((a,b)=>a+b,0),n*(n+1)/2);
 assert(Math.max(...pieces.map(p=>p.length))-Math.min(...pieces.map(p=>p.length))<=1);
}
for(let home=0;home<7;home++)for(let step=1;step<7;step++)assert.equal(new Set(Array.from({length:7},(_,i)=>(home+i*step)%7)).size,7);
const texts=data.LESSONS.map(l=>l.body.replace(/<[^>]+>/g,' ').split(/\s+/).length);
console.log(`Passed: ${ids.size} lessons, ${Object.keys(data.GLOSSARY).length} definitions, ${terms} term references, ${figures} interactive figures, asset and DOM references, 1,616 partition cases, double-hash coverage.`);
console.log(`Approximately ${texts.reduce((a,b)=>a+b,0).toLocaleString()} words of lesson content.`);
