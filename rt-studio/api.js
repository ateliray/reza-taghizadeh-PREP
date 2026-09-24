import { config } from './config.js';
import { initialState, applyCommand, scoped } from './domain.js';
export const configured=!!(config.supabaseUrl&&config.publishableKey);
const STATE='rt-studio-demo-v1',SESSION='rt-studio-session-v1';
let mode='demo',session=null,demoUser='reza';
try{session=JSON.parse(sessionStorage.getItem(SESSION)||'null');}catch{}
export function isDemo(){return mode==='demo';}
export function getSession(){return session;}
export function selectDemoUser(id){demoUser=id;}
async function http(path,options={}){
  const r=await fetch(config.supabaseUrl+path,{...options,headers:{apikey:config.publishableKey,'Content-Type':'application/json',...options.headers}});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error_description||data.message||data.error||'ارتباط با سرویس برقرار نشد.');return data;
}
async function renew(){if(!session)return;if(session.expires_at*1000>Date.now()+60000)return;session=await http('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});sessionStorage.setItem(SESSION,JSON.stringify(session));}
async function remote(action,args={}){await renew();return http('/functions/v1/rt-studio',{method:'POST',headers:{Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,args,requestId:crypto.randomUUID()})});}
function localState(){const raw=localStorage.getItem(STATE);if(!raw)return initialState(true);try{const state=JSON.parse(raw);if(state.schema!==1)throw Error();return state;}catch{throw new Error('اطلاعات ذخیره‌شده خوانده نشد. ابتدا خروجی پشتیبان مرورگر را بررسی کنید.');}}
export async function login(email,password){session=await http('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});sessionStorage.setItem(SESSION,JSON.stringify(session));mode='live';return load();}
export async function enter(live=false){mode=live?'live':'demo';return load();}
export async function logout(){if(mode==='live'&&session)await http('/auth/v1/logout',{method:'POST',headers:{Authorization:'Bearer '+session.access_token}}).catch(()=>{});session=null;sessionStorage.removeItem(SESSION);}
export async function load(){if(mode==='live')return remote('read');const s=localState();const user=s.members.find(m=>m.id===demoUser);return {state:scoped(s,user),user,version:0};}
export async function command(action,args){if(mode==='live')return remote(action,args);const next=applyCommand(localState(),demoUser,action,args,{demo:true});try{localStorage.setItem(STATE,JSON.stringify(next));}catch{throw new Error('ذخیره‌سازی مرورگر پر شده؛ عملیات ذخیره نشد.');}return load();}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('rt-studio-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function putFile(path,file){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('files','readwrite');tx.objectStore('files').put(file,path);tx.oncomplete=()=>{d.close();resolve();};tx.onerror=()=>{d.close();reject(tx.error);};});}
async function getFile(path){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('files').objectStore('files').get(path);r.onsuccess=()=>{d.close();r.result?resolve(r.result):reject(new Error('فایل در این مرورگر موجود نیست.'));};r.onerror=()=>{d.close();reject(r.error);};});}
export async function makePreview(file,label){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('برای پیش‌نمایش، تصویر JPG، PNG یا WebP شیت یا رندر را انتخاب کنید.');
  if(file.size>25*1024*1024)throw new Error('تصویر پیش‌نمایش باید کمتر از ۲۵ مگابایت باشد.');
  const bitmap=await createImageBitmap(file);const scale=Math.min(1,1100/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  ctx.fillStyle='rgba(5,15,25,.8)';ctx.fillRect(0,canvas.height-70,canvas.width,70);ctx.fillStyle='#fff';ctx.font='bold '+Math.max(12,canvas.width/40)+'px sans-serif';ctx.textAlign='center';ctx.fillText('RT STUDIO • REVIEW ONLY • '+label,canvas.width/2,canvas.height-28,canvas.width-20);
  ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(-Math.PI/6);ctx.fillStyle='rgba(255,255,255,.35)';ctx.font='bold '+Math.max(18,canvas.width/12)+'px sans-serif';ctx.fillText('RT STUDIO / PREVIEW',0,0,canvas.width*.9);ctx.restore();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.55));if(!blob||blob.size>500000)throw new Error('ساخت پیش‌نمایش سبک ناموفق بود؛ تصویر ساده‌تری انتخاب کنید.');return new File([blob],'review-v1.jpg',{type:'image/jpeg'});
}
export async function upload(file,projectId,taskId,kind='original'){
  if(!file||file.size===0||file.size>50*1024*1024)throw new Error('فایل باید بین ۱ بایت و ۵۰ مگابایت باشد.');
  if(mode==='live'){
    await renew();const r=await fetch(config.supabaseUrl+'/functions/v1/rt-studio?action=upload&projectId='+encodeURIComponent(projectId)+'&taskId='+encodeURIComponent(taskId)+'&kind='+kind+'&name='+encodeURIComponent(file.name),{method:'POST',headers:{apikey:config.publishableKey,Authorization:'Bearer '+session.access_token,'Content-Type':file.type||'application/octet-stream'},body:file});const data=await r.json();if(!r.ok)throw new Error(data.error||'بارگذاری ناموفق بود.');return data.file;
  }
  const path=projectId+'/'+crypto.randomUUID();await putFile(path,file);return {path,name:file.name,size:file.size,kind};
}
export async function download(file){if(file.demo)throw new Error('این فایل نمونه است؛ برای آزمون فایل واقعی بارگذاری کنید.');let blob;if(mode==='live'){const data=await remote('download',{path:file.path});const r=await fetch(data.url);if(!r.ok)throw new Error('دریافت فایل ناموفق بود.');blob=await r.blob();}else blob=await getFile(file.path);const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name||'RT-Studio-file';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export async function backup(){const data=mode==='demo'?localState():(await load()).state;const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='RT-Studio-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
