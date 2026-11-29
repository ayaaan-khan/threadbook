import fs from 'node:fs';
import assert from 'node:assert/strict';
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
const source=fs.readFileSync('worker/index.js','utf8');
const module=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
assert.equal(typeof module.default.fetch,'function');
fs.copyFileSync('worker/index.js','dist/server/index.js');
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Built and validated the Comfort sync Worker.');
