const PROFILE='personal';
const ORIGIN='https://ayaaan-khan.github.io';
const SESSION_AGE=60*24*60*60*1000;
const WINDOW=15*60*1000;
const encoder=new TextEncoder();
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
const bytesToHex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const hexToBytes=hex=>Uint8Array.from(hex.match(/.{2}/g)||[],h=>parseInt(h,16));
const randomHex=n=>bytesToHex(crypto.getRandomValues(new Uint8Array(n)));
async function signingKey(secret){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
export async function pinDigest(pin,salt,pepper){return bytesToHex(new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey(pepper),encoder.encode(salt+':'+pin))));}
async function verifyPin(pin,config,pepper){if(!/^[a-f0-9]{64}$/.test(config.digest))return false;return crypto.subtle.verify('HMAC',await signingKey(pepper),hexToBytes(config.digest),encoder.encode(config.salt+':'+pin));}
async function sha256(value){return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))));}
function cors(request){const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};if(request.headers.get('Origin')===ORIGIN){headers['Access-Control-Allow-Origin']=ORIGIN;headers['Access-Control-Allow-Methods']='GET, POST, PATCH, OPTIONS';headers['Access-Control-Allow-Headers']='Authorization, Content-Type';headers['Access-Control-Max-Age']='600';}return headers;}
function json(request,value,status=200,extra={}){return Response.json(value,{status,headers:{...cors(request),...extra}});}
function validPin(value){return typeof value==='string'&&/^\d{4,8}$/.test(value);}
function plainObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype;}
async function bodyJSON(request){
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new HttpError(415,'Use a JSON request.');
 if(Number(request.headers.get('content-length'))>2048)throw new HttpError(413,'Request too large.');
 const reader=request.body?.getReader();if(!reader)throw new HttpError(400,'Missing request.');let size=0;const chunks=[];
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();throw new HttpError(413,'Request too large.');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 try{const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!plainObject(result))throw Error();return result;}catch{throw new HttpError(400,'Invalid request.');}
}
function exactKeys(body,keys){if(Object.keys(body).some(k=>!keys.includes(k)))throw new HttpError(400,'Unknown request field.');}
function validateSettings(body){
 if(!plainObject(body)||!Object.keys(body).length)throw new HttpError(400,'Choose a setting to update.');
 const allowed={theme:v=>['dark','amber','midnight','light','forest'].includes(v),font:v=>['retro','square','clear','mono'].includes(v),fontSize:v=>Number.isInteger(v)&&v>=16&&v<=24,focus:v=>typeof v==='boolean',motion:v=>typeof v==='boolean',scrollSpeed:v=>Number.isInteger(v)&&v>=20&&v<=300&&v%10===0,swipeSpeed:v=>Number.isInteger(v)&&v>=60&&v<=160&&v%10===0,mathFont:v=>['classic','normal','roman','italic','bold','sans','mono'].includes(v)};
 for(const [key,value] of Object.entries(body))if(!Object.hasOwn(allowed,key)||!allowed[key](value))throw new HttpError(400,'Invalid reading setting.');
 return body;
}
async function authConfig(env){
 await env.DB.prepare('INSERT OR IGNORE INTO auth_config (profile_id,salt,digest,auth_version,updated_at) VALUES (?,?,?,1,?)').bind(PROFILE,env.INITIAL_PIN_SALT,env.INITIAL_PIN_DIGEST,Date.now()).run();
 return env.DB.prepare('SELECT * FROM auth_config WHERE profile_id=?').bind(PROFILE).first();
}
async function rateLimit(request,env,scope,max){
 const now=Date.now(),window=Math.floor(now/WINDOW),peer=request.headers.get('CF-Connecting-IP')||'unknown';
 const key=await pinDigest(scope+':'+peer+':'+window,'rate-limit',env.PIN_PEPPER);
 const row=await env.DB.prepare('INSERT INTO login_limits (key,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(key,(window+1)*WINDOW).first();
 if(row.attempts>max)throw new HttpError(429,'Too many attempts. Please try again in a few minutes.');
}
async function authenticate(request,env){
 const header=request.headers.get('authorization')||'';if(!/^Bearer [a-f0-9]{64}$/.test(header))throw new HttpError(401,'Sign in with your PIN.');
 const tokenHash=await sha256(header.slice(7));
 const session=await env.DB.prepare('SELECT s.token_hash,s.profile_id,s.auth_version,s.expires_at FROM sessions s JOIN auth_config a ON s.profile_id=a.profile_id AND s.auth_version=a.auth_version WHERE s.token_hash=? AND s.expires_at>? AND s.profile_id=?').bind(tokenHash,Date.now(),PROFILE).first();
 if(!session)throw new HttpError(401,'Your sign-in expired. Enter your PIN again.');return session;
}
async function readPreferences(env){const row=await env.DB.prepare('SELECT settings_json,revision,updated_at FROM preferences WHERE profile_id=?').bind(PROFILE).first();return {preferences:row?JSON.parse(row.settings_json):{},revision:row?.revision||0,updatedAt:row?.updated_at||0};}
async function login(request,env,ctx){
 await rateLimit(request,env,'login',12);const body=await bodyJSON(request);exactKeys(body,['pin']);
 if(!validPin(body.pin))throw new HttpError(400,'Use a PIN with 4 to 8 digits.');
 const config=await authConfig(env);if(!await verifyPin(body.pin,config,env.PIN_PEPPER))throw new HttpError(401,'That PIN did not match.');
 const token=randomHex(32),tokenHash=await sha256(token),expiresAt=Date.now()+SESSION_AGE;
 const created=await env.DB.prepare('INSERT INTO sessions (token_hash,profile_id,auth_version,expires_at) SELECT ?,profile_id,auth_version,? FROM auth_config WHERE profile_id=? AND auth_version=? AND digest=?').bind(tokenHash,expiresAt,PROFILE,config.auth_version,config.digest).run();
 if(created.meta.changes!==1)throw new HttpError(409,'The PIN changed. Please sign in again.');
 if(ctx?.waitUntil)ctx.waitUntil(env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions WHERE expires_at<? LIMIT 100)').bind(Date.now()),env.DB.prepare('DELETE FROM login_limits WHERE key IN (SELECT key FROM login_limits WHERE expires_at<? LIMIT 100)').bind(Date.now())]).catch(()=>{}));
 return json(request,{token,expiresAt,...await readPreferences(env)});
}
async function patchPreferences(request,env){
 const session=await authenticate(request,env);const patch=validateSettings(await bodyJSON(request));
 await env.DB.prepare('INSERT OR IGNORE INTO preferences (profile_id,settings_json,revision,updated_at) VALUES (?,\'{}\',0,?)').bind(PROFILE,Date.now()).run();
 for(let attempt=0;attempt<5;attempt++){
  const current=await readPreferences(env),merged={...current.preferences,...patch},now=Date.now();
  const result=await env.DB.prepare('UPDATE preferences SET settings_json=?,revision=revision+1,updated_at=? WHERE profile_id=? AND revision=? AND EXISTS (SELECT 1 FROM sessions s JOIN auth_config a ON s.profile_id=a.profile_id AND s.auth_version=a.auth_version WHERE s.token_hash=? AND s.expires_at>? AND s.profile_id=?)').bind(JSON.stringify(merged),now,PROFILE,current.revision,session.token_hash,now,PROFILE).run();
  if(result.meta.changes===1)return json(request,{preferences:merged,revision:current.revision+1,updatedAt:now});
  await authenticate(request,env);
 }
 throw new HttpError(409,'Settings changed at the same time. Please retry.');
}
async function changePin(request,env){
 const session=await authenticate(request,env);await rateLimit(request,env,'change-pin',6);const body=await bodyJSON(request);exactKeys(body,['currentPin','newPin']);
 if(!validPin(body.currentPin)||!validPin(body.newPin))throw new HttpError(400,'Use PINs with 4 to 8 digits.');
 const config=await authConfig(env);if(!await verifyPin(body.currentPin,config,env.PIN_PEPPER))throw new HttpError(401,'The current PIN did not match.');
 const salt=randomHex(16),digest=await pinDigest(body.newPin,salt,env.PIN_PEPPER),version=config.auth_version+1;
 const results=await env.DB.batch([
  env.DB.prepare('UPDATE auth_config SET salt=?,digest=?,auth_version=?,updated_at=? WHERE profile_id=? AND auth_version=? AND digest=? AND EXISTS (SELECT 1 FROM sessions WHERE token_hash=? AND profile_id=? AND auth_version=? AND expires_at>?)').bind(salt,digest,version,Date.now(),PROFILE,config.auth_version,config.digest,session.token_hash,PROFILE,config.auth_version,Date.now()),
  env.DB.prepare('UPDATE sessions SET auth_version=? WHERE token_hash=? AND EXISTS (SELECT 1 FROM auth_config WHERE profile_id=? AND auth_version=? AND digest=?)').bind(version,session.token_hash,PROFILE,version,digest),
  env.DB.prepare('DELETE FROM sessions WHERE profile_id=? AND token_hash<>? AND auth_version<? AND EXISTS (SELECT 1 FROM auth_config WHERE profile_id=? AND auth_version=? AND digest=?)').bind(PROFILE,session.token_hash,version,PROFILE,version,digest)
 ]);
 if(results[0].meta.changes!==1){await authenticate(request,env);throw new HttpError(409,'The PIN changed at the same time. Please retry.');}
 return json(request,{ok:true});
}
export default {
 async fetch(request,env,ctx){
  const origin=request.headers.get('Origin');if(origin&&origin!==ORIGIN)return json(request,{error:'Origin not allowed.'},403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors(request)});
  const path=new URL(request.url).pathname.replace(/\/+$/,'')||'/';
  if(path==='/'&&request.method==='GET')return Response.redirect(ORIGIN+'/threadbook/',302);
  if(path==='/health'&&request.method==='GET')return json(request,{status:'ok'});
  if(!env.DB||!env.PIN_PEPPER||!env.INITIAL_PIN_SALT||!env.INITIAL_PIN_DIGEST)return json(request,{error:'Sync is temporarily unavailable.'},503);
  try{
   if(path==='/api/login'&&request.method==='POST')return await login(request,env,ctx);
   if(path==='/api/preferences'&&request.method==='GET'){await authenticate(request,env);return json(request,await readPreferences(env));}
   if(path==='/api/preferences'&&request.method==='PATCH')return await patchPreferences(request,env);
   if(path==='/api/change-pin'&&request.method==='POST')return await changePin(request,env);
   if(path==='/api/logout'&&request.method==='POST'){const session=await authenticate(request,env);await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(session.token_hash).run();return json(request,{ok:true});}
   return json(request,{error:'Not found.'},404);
  }catch(error){if(error instanceof HttpError)return json(request,{error:error.message},error.status,error.status===429?{'Retry-After':'900'}:{});console.error('comfort_sync_request_failed',error?.name);return json(request,{error:'Sync is temporarily unavailable.'},503);}
 }
};
