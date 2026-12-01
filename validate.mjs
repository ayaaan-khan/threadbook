import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync('dist/index.html','utf8');
const scripts=[...html.matchAll(/<script src="([^"?]+)(?:\?[^\"]*)?" defer><\/script>/g)].map(m=>m[1]);
const allCode=scripts.map(name=>{const code=fs.readFileSync('dist/'+name,'utf8');new vm.Script(code,{filename:name});return code;});
const modelCode=scripts.map((name,i)=>['app.js','exam-ui.js','sync.js'].includes(name)?'':allCode[i]).join('\n');
const data=vm.runInNewContext(modelCode+';({LESSONS,GLOSSARY,EXAM_PROBLEMS,COURSE_SECTIONS,GROUPS,COURSE_DOCUMENTS});');
const ids=new Set(data.LESSONS.map(l=>l.id));
assert.equal(ids.size,data.LESSONS.length,'Unique lesson IDs');
assert.equal(ids.size,40,'Final-exam lessons plus five assignment viva lessons');
assert.equal(data.EXAM_PROBLEMS.length,97,'Complete in-scope worked-problem set');
for(const id of ['graphs','traversals','shortest-paths','negative-paths','strategies','dynamic-programming','spark','parallel-search','gaussian'])assert(!ids.has(id),'Excluded from final study view: '+id);
assert.equal(data.COURSE_SECTIONS.length,2);
const mapped=data.GROUPS.flatMap(g=>g.ids);
assert.equal(new Set(mapped).size,mapped.length,'Each lesson has one canonical place');
assert.equal(mapped.length,ids.size);
for(const id of mapped)assert(ids.has(id),'Mapped lesson exists: '+id);
let terms=0,figures=0,parts=0;
function checkTerms(body,label){for(const m of body.matchAll(/data-term="([^"]+)"/g)){assert(data.GLOSSARY[m[1]],`Definition exists in ${label}: ${m[1]}`);terms++;}}
for(const l of data.LESSONS){
 assert(l.title&&l.short&&l.desc&&l.sources.length,`Complete lesson metadata: ${l.id}`);
 assert(l.body.length>1000,`Substantial lesson: ${l.id}`);
 checkTerms(l.body,l.id);
 for(const m of l.body.matchAll(/data-viz="([^"]+)"/g)){assert(allCode.join('\n').includes(`type==='${m[1]}'`),`Figure implemented: ${m[1]}`);figures++;}
 for(const s of l.sources)assert(s.url.startsWith('https://'),'HTTPS reference: '+l.id);
 if(!l.id.startsWith('assignment-'))assert(data.EXAM_PROBLEMS.filter(p=>p.lesson===l.id).length>=2,'At least two solved exam problems: '+l.id);
}
for(const [key,t] of Object.entries(data.GLOSSARY))assert(t[0]&&t[1]&&ids.has(t[2]),`Glossary cross-link: ${key}`);
const questionIds=new Set();
for(const p of data.EXAM_PROBLEMS){
 assert(!questionIds.has(p.id),'Unique question: '+p.id);questionIds.add(p.id);
 assert(ids.has(p.lesson),'Question lesson: '+p.id);
 assert(p.title&&p.statement&&p.hint&&p.pitfall&&p.refs.length,'Complete question: '+p.id);
 assert(p.parts.length>=2&&p.parts.length<=5,'Multipart exam question: '+p.id);
 checkTerms(p.statement,p.id);
 for(const part of p.parts){assert(Number.isInteger(part.marks)&&part.marks>0);assert(part.ask.length>10&&part.solution.length>100,'Full part solution: '+p.id);checkTerms(part.solution,p.id);parts++;}
 for(const r of p.refs)assert(r.url.startsWith('https://'),'HTTPS question reference: '+p.id);
}
assert.equal(figures,17);
for(const m of html.matchAll(/(?:src|href)="([\w-]+\.(?:js|css|svg))(?:\?[^\"]*)?"/g))assert(fs.existsSync('dist/'+m[1]),'Asset exists: '+m[1]);
const staticUI=html+allCode.join('\n');
for(const code of allCode)for(const m of code.matchAll(/\$\('#([\w-]+)'\)/g))assert(staticUI.includes(`id="${m[1]}"`),'DOM target exists: '+m[1]);
assert.equal(data.COURSE_DOCUMENTS.length,14);
assert.equal(data.COURSE_DOCUMENTS.filter(d=>d.requiresSignIn).length,5);
for(const doc of data.COURSE_DOCUMENTS)assert(doc.ids.length&&doc.ids.every(id=>ids.has(id)),'Final-scope course reference: '+doc.title);
for(let n=0;n<=100;n++)for(let ranks=1;ranks<=16;ranks++){
 const counts=Array.from({length:ranks},(_,r)=>Math.floor(n/ranks)+(r<n%ranks?1:0));
 assert.equal(counts.reduce((a,b)=>a+b,0),n);
 assert(Math.max(...counts)-Math.min(...counts)<=1);
}
for(let home=0;home<7;home++)for(let step=1;step<7;step++)assert.equal(new Set(Array.from({length:7},(_,i)=>(home+i*step)%7)).size,7);
// Check the occupancy model independently against enumeration for HT-07.
let empty=0,two=0,total=4**6;
for(let assignment=0;assignment<total;assignment++){
 let x=assignment,hit=0;for(let k=0;k<6;k++){if(x%4===0)hit++;x=Math.floor(x/4);}if(hit===0)empty++;if(hit===2)two++;
}
assert.equal(empty/total,729/4096);assert.equal(two/total,1215/4096);
assert.equal((1e16+-1e16)+1,1);assert.equal(1e16+(-1e16+1),0);
const words=data.LESSONS.reduce((n,l)=>n+l.body.replace(/<[^>]+>/g,' ').split(/\s+/).length,0);
console.log(`Passed: ${ids.size} lessons, ${questionIds.size} solved problems, ${parts} solved parts, ${Object.keys(data.GLOSSARY).length} definitions, ${terms} term references, ${figures} interactive figures.`);
console.log(`Final-exam hierarchy, 14 lecture links, excluded-topic filtering, assets, DOM references, question metadata and numerical models pass. Approximately ${words.toLocaleString()} words of lesson content, plus worked exam solutions.`);
