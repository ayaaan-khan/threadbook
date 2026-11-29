window.ThreadbookSync=(()=>{
 const API='https://threadbook-ayaan.bigcrystal5.chatgpt.site',SESSION_KEY='threadbook-sync-session',PENDING_KEY='threadbook-sync-pending';
 const KEYS=['theme','font','fontSize','focus','motion','scrollSpeed','swipeSpeed','mathFont'];
 let token='',pending={},revision=-1,epoch=0,running=false,timer,initialized=false;
 const el=id=>document.getElementById(id);
 const readStorage=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
 const writeStorage=(key,value)=>{try{value===null?localStorage.removeItem(key):localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const ownPrefs=value=>Object.fromEntries(Object.entries(value||{}).filter(([k])=>KEYS.includes(k)));
 function gate(locked){document.body.classList.toggle('site-locked',locked);const dialog=el('pin-dialog');if(locked){if(!dialog.open){dialog.showModal();el('pin-heading').focus({preventScroll:true});}}else if(dialog.open)dialog.close();}
 function status(message){if(el('sync-status'))el('sync-status').textContent=message;if(el('sync-sign-in'))el('sync-sign-in').hidden=!!token;if(el('sync-sign-out'))el('sync-sign-out').hidden=!token;if(el('change-pin-section'))el('change-pin-section').hidden=!token;}
 function rememberPending(){writeStorage(PENDING_KEY,pending);}
 function signOutLocal(message){epoch++;token='';revision=-1;writeStorage(SESSION_KEY,null);status(message||'Sign in with your PIN to sync your reading settings.');gate(true);}
 async function request(path,method='GET',body,session=token){
  const response=await fetch(API+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(session?{Authorization:'Bearer '+session}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit'});
  let data;try{data=await response.json();}catch{throw Error('Sync is temporarily unavailable.');}
  if(!response.ok){const error=Error(data.error||'Sync is temporarily unavailable.');error.status=response.status;throw error;}return data;
 }
 function applyServer(data){if(!Number.isInteger(data.revision)||data.revision<revision)return;revision=data.revision;const serverPrefs=ownPrefs(data.preferences);if(Number.isFinite(serverPrefs.scrollSpeed)&&serverPrefs.scrollSpeed<300&&!Object.hasOwn(pending,'scrollSpeed')){pending.scrollSpeed=300;rememberPending();}window.ThreadbookComfort.apply({...serverPrefs,...pending});}
 function schedule(delay=300){clearTimeout(timer);timer=setTimeout(tick,delay);}
 async function tick(){
  if(!token||running||document.visibilityState==='hidden')return;running=true;const version=epoch;let retryDelay=300;
  try{
   const sent={...pending},hasChanges=Object.keys(sent).length>0;
   const data=await request('/api/preferences',hasChanges?'PATCH':'GET',hasChanges?sent:undefined);
   if(version!==epoch)return;
   if(hasChanges){for(const [key,value] of Object.entries(sent))if(pending[key]===value)delete pending[key];rememberPending();}
   applyServer(data);gate(false);status(Object.keys(pending).length?'Saving your latest changes…':'Settings synced across your devices.');
  }catch(error){if(version!==epoch)return;if(error.status===401)signOutLocal('Enter your PIN again to continue syncing. Your local settings are kept.');else{retryDelay=15000;status('Saved on this device. Sync will retry when the connection returns.');if(document.body.classList.contains('site-locked'))el('pin-error').textContent='Connect to the internet to verify your PIN and open Threadbook.';}}
  finally{running=false;if(version===epoch&&token&&Object.keys(pending).length)schedule(retryDelay);}
 }
 function updatePinDots(){const value=el('sign-in-pin').value;el('pin-dots').setAttribute('aria-label',`PIN, ${value.length} of 4 digits entered`);el('pin-dots').querySelectorAll('span').forEach((dot,index)=>dot.classList.toggle('filled',index<value.length));}
 function openPin(){if(el('settings-dialog').open)el('settings-dialog').close();el('pin-error').textContent='';el('sign-in-pin').value='';updatePinDots();if(!el('pin-dialog').open){el('pin-dialog').showModal();el('pin-heading').focus({preventScroll:true});}}
 async function login(event){
  event.preventDefault();const pin=el('sign-in-pin').value;if(!/^\d{4}$/.test(pin)){el('pin-error').textContent='Enter all four digits.';return;}
  const version=++epoch;el('pin-submit').disabled=true;el('pin-keypad').querySelectorAll('button').forEach(button=>button.disabled=true);el('pin-error').textContent='';
  try{
  const data=await request('/api/login','POST',{pin},'');if(version!==epoch)return;token=data.token;revision=-1;gate(false);
   for(const [key,value] of Object.entries(window.ThreadbookComfort.read()))if(!Object.hasOwn(data.preferences||{},key)&&!Object.hasOwn(pending,key))pending[key]=value;rememberPending();
   applyServer(data);el('sign-in-pin').value='';updatePinDots();gate(false);status('Signed in. Syncing your comfort settings…');schedule();
  }catch(error){if(version===epoch){el('pin-error').textContent=error.message||'Could not sign in. Please retry.';el('sign-in-pin').value='';updatePinDots();}}
  finally{el('pin-submit').disabled=false;el('pin-keypad').querySelectorAll('button').forEach(button=>button.disabled=false);}
 }
 async function logout(){const previous=token;signOutLocal();if(previous)try{await request('/api/logout','POST',{},previous);}catch{}}
 async function changePin(event){event.preventDefault();const currentPin=el('current-pin').value,newPin=el('new-pin').value;el('change-pin-status').textContent='Updating…';try{await request('/api/change-pin','POST',{currentPin,newPin});el('current-pin').value='';el('new-pin').value='';el('change-pin-status').textContent='PIN updated. Other devices will need the new PIN.';}catch(error){el('change-pin-status').textContent=error.message;}}
 function init(){
  if(initialized)return;initialized=true;pending=ownPrefs(readStorage(PENDING_KEY));writeStorage(SESSION_KEY,null);token='';
  el('sync-sign-in').onclick=openPin;el('sync-sign-out').onclick=logout;el('pin-form').onsubmit=login;el('pin-dialog').addEventListener('cancel',e=>e.preventDefault());el('pin-keypad').addEventListener('click',e=>{const key=e.target.closest('button');if(!key||key.disabled)return;const input=el('sign-in-pin');if(key.dataset.pinAction==='backspace')input.value=input.value.slice(0,-1);else if(key.dataset.pinDigit&&input.value.length<4)input.value+=key.dataset.pinDigit;updatePinDots();el('pin-error').textContent='';if(input.value.length===4)setTimeout(()=>{if(el('pin-dialog').open&&!el('pin-submit').disabled)el('pin-form').requestSubmit();},100);});for(const id of ['current-pin','new-pin'])el(id).addEventListener('input',e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,8));el('change-pin-form').onsubmit=changePin;
  status(token?'Checking your saved comfort settings…':'Enter your PIN to open Threadbook.');gate(true);
  if(API.startsWith('__')){status('Cloud sign-in is unavailable. Enter Threadbook after the sync API is connected.');gate(true);return;}
  if(token)tick();else setTimeout(openPin,0);
  setInterval(tick,15000);window.addEventListener('online',tick);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick();});
  window.addEventListener('storage',event=>{if(event.key===SESSION_KEY){epoch++;const session=readStorage(SESSION_KEY);token=session?.expiresAt>Date.now()?session.token:'';revision=-1;status(token?'Checking synced settings…':'Enter your PIN to open Threadbook.');gate(true);tick();}});
 }
 return {init,preferencesChanged(patch){Object.assign(pending,ownPrefs(patch));rememberPending();if(token){status('Saving your comfort settings…');schedule();}else status('Saved on this device. Sign in with your PIN to sync it.');},refresh:tick};
})();
