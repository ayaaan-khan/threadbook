import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import worker,{pinDigest} from '../worker/index.js';
class D1 {
 constructor(){this.db=new DatabaseSync(':memory:');for(const file of fs.readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')))this.db.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));}
 prepare(sql){const db=this.db;let values=[];const statement={bind(...args){values=args;return statement;},async first(){return db.prepare(sql).get(...values)||null;},async run(){const result=db.prepare(sql).run(...values);return {success:true,meta:{changes:Number(result.changes)}};}};return statement;}
 async batch(statements){this.db.exec('BEGIN');try{const result=[];for(const statement of statements)result.push(await statement.run());this.db.exec('COMMIT');return result;}catch(error){this.db.exec('ROLLBACK');throw error;}}
}
async function fixture(){const env={DB:new D1(),PIN_PEPPER:'test-only-pepper-with-no-production-value',INITIAL_PIN_SALT:'test-salt'};env.INITIAL_PIN_DIGEST=await pinDigest('1357',env.INITIAL_PIN_SALT,env.PIN_PEPPER);return env;}
function req(path,method='GET',body,token,extra={}){return new Request('https://sync.example'+path,{method,headers:{Origin:'https://ayaaan-khan.github.io',...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{}),...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});}
async function call(env,...args){const response=await worker.fetch(req(...args),env);return {response,status:response.status,data:await response.json()};}
async function signIn(env,pin='1357'){const result=await call(env,'/api/login','POST',{pin});assert.equal(result.status,200);return result.data.token;}
test('PIN auth, settings persistence and exact CORS',async()=>{
 const env=await fixture();assert.equal((await call(env,'/api/preferences')).status,401);
 assert.equal((await call(env,'/api/login','POST',{pin:'9999'})).status,401);
 const token=await signIn(env);const saved=await call(env,'/api/preferences','PATCH',{font:'square',theme:'amber',motion:false},token);assert.equal(saved.status,200);assert.equal(saved.data.revision,1);
 const second=await signIn(env);const result=await call(env,'/api/preferences','GET',undefined,second);assert.deepEqual(result.data.preferences,{font:'square',theme:'amber',motion:false});assert.equal(result.response.headers.get('Access-Control-Allow-Origin'),'https://ayaaan-khan.github.io');
 assert.equal((await call(env,'/api/preferences','GET',undefined,token,{Origin:'https://other.example'})).status,403);
 assert.equal((await worker.fetch(req('/api/preferences','OPTIONS'),env)).status,204);
});
test('strict fields and payload limits',async()=>{
 const env=await fixture(),token=await signIn(env);
 for(const patch of [{font:'unknown'},{theme:'unknown'},{fontSize:25},{fontSize:18.2},{motion:'true'},{focus:0},{notes:'private'},{profile:'another'},{}])assert.equal((await call(env,'/api/preferences','PATCH',patch,token)).status,400);
 assert.equal((await call(env,'/api/login','POST',{pin:'1357',username:'unused'})).status,400);
 assert.equal((await call(env,'/api/preferences','PATCH',{theme:'x'.repeat(2100)},token)).status,413);
 const response=await worker.fetch(req('/api/login','POST',{pin:'1357'}),{});assert.equal(response.status,503);
});
test('reader speeds sync only inside their supported ranges',async()=>{
 const env=await fixture(),token=await signIn(env);
 assert.equal((await call(env,'/api/preferences','PATCH',{scrollSpeed:60,swipeSpeed:110},token)).status,200);
 assert.deepEqual((await call(env,'/api/preferences','GET',undefined,token)).data.preferences,{scrollSpeed:60,swipeSpeed:110});
 assert.equal((await call(env,'/api/preferences','PATCH',{scrollSpeed:22},token)).status,400);
 assert.equal((await call(env,'/api/preferences','PATCH',{swipeSpeed:61},token)).status,400);
});
test('math font preferences sync and reject unknown styles',async()=>{
 const env=await fixture(),token=await signIn(env);
 assert.equal((await call(env,'/api/preferences','PATCH',{mathFont:'sans'},token)).status,200);
 assert.equal((await call(env,'/api/preferences','GET',undefined,token)).data.preferences.mathFont,'sans');
 assert.equal((await call(env,'/api/preferences','PATCH',{mathFont:'comic'},token)).status,400);
});
test('concurrent changes to different settings survive CAS conflicts',async()=>{
 const env=await fixture(),a=await signIn(env),b=await signIn(env);
 const results=await Promise.all([call(env,'/api/preferences','PATCH',{font:'mono'},a),call(env,'/api/preferences','PATCH',{theme:'midnight'},b)]);assert(results.every(r=>r.status===200));
 const result=await call(env,'/api/preferences','GET',undefined,a);assert.deepEqual(result.data.preferences,{font:'mono',theme:'midnight'});assert.equal(result.data.revision,2);
});
test('PIN change keeps current session, revokes another and survives bootstrap',async()=>{
 const env=await fixture(),a=await signIn(env),b=await signIn(env);
 assert.equal((await call(env,'/api/change-pin','POST',{currentPin:'1357',newPin:'2468'},a)).status,200);
 assert.equal((await call(env,'/api/preferences','GET',undefined,a)).status,200);
 assert.equal((await call(env,'/api/preferences','GET',undefined,b)).status,401);
 assert.equal((await call(env,'/api/login','POST',{pin:'1357'})).status,401);
 assert.equal((await call(env,'/api/login','POST',{pin:'2468'})).status,200);
});
test('logout and expiry reject later writes',async()=>{
 const env=await fixture(),a=await signIn(env);assert.equal((await call(env,'/api/logout','POST',{},a)).status,200);assert.equal((await call(env,'/api/preferences','PATCH',{font:'clear'},a)).status,401);
 const b=await signIn(env);env.DB.db.exec('UPDATE sessions SET expires_at=0');assert.equal((await call(env,'/api/preferences','GET',undefined,b)).status,401);
});
test('PIN attempts are limited atomically',async()=>{
 const env=await fixture();for(let i=0;i<12;i++)assert.equal((await call(env,'/api/login','POST',{pin:'9999'})).status,401);
 const limited=await call(env,'/api/login','POST',{pin:'1357'});assert.equal(limited.status,429);assert.equal(limited.response.headers.get('Retry-After'),'900');
});
test('a delayed request cannot write after its session is revoked',async()=>{
 const env=await fixture(),a=await signIn(env),b=await signIn(env);let release;
 const body=new ReadableStream({start(controller){release=()=>{controller.enqueue(new TextEncoder().encode('{"font":"mono"}'));controller.close();};}});
 const request=new Request('https://sync.example/api/preferences',{method:'PATCH',headers:{Origin:'https://ayaaan-khan.github.io','Content-Type':'application/json',Authorization:'Bearer '+b},body,duplex:'half'});
 const pending=worker.fetch(request,env);await new Promise(resolve=>setImmediate(resolve));
 assert.equal((await call(env,'/api/change-pin','POST',{currentPin:'1357',newPin:'2468'},a)).status,200);release();assert.equal((await pending).status,401);
});
