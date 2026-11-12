import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const studio=path.join(root,'rt-studio/review-v31');
const read=name=>fs.readFileSync(path.join(studio,name),'utf8');

// This is a Node state/handler test, not a simulated browser or layout test.
// Minimal nodes let the actual unchanged v31 handlers run without a DOM package.
function fixture({auth=false,role='owner'}={}){
 const nodes=new Map(),listeners={};
 const node=selector=>{
  if(!nodes.has(selector))nodes.set(selector,{
   innerHTML:'',textContent:'',value:'',open:false,hidden:false,style:{},dataset:{},
   classList:{toggle(){},add(){},remove(){}},addEventListener(){},setAttribute(){},
   focus(){},reset(){},showModal(){this.open=true;},close(){this.open=false;}
  });
  return nodes.get(selector);
 };
 const context=vm.createContext({
  document:{querySelector:node,querySelectorAll:()=>[],addEventListener:(type,fn)=>listeners[type]=fn},
  window:{addEventListener(){}},location:{search:'?role='+role,href:''},
  URLSearchParams,URL:{createObjectURL:()=> 'blob:local-test'},
  FormData:class{constructor(values){this.values=values;}get(key){return this.values[key]??null;}},
  setTimeout:()=>1,clearTimeout(){},console
 });
 const run=code=>vm.runInContext(code,context);
 if(auth){
  const scripts=[...read('rt-studio-v31-auth.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  for(const [,code]of scripts)if(code.trim())run(code);
 }else for(const file of ['media.js','avatars.js','roles.js'])run(read(file));
 return {run,node,context,
  changeRole(value){node('#role').onchange({target:{value}});},
  async click(action,id=''){await listeners.click({target:{closest:()=>({dataset:{action,id},disabled:false})}});},
  async submit(values){node('#form-error').textContent='';await node('#action-form').onsubmit({preventDefault(){},target:values,submitter:{disabled:false,isConnected:true}});},
  authSubmit(values){context.formValues={...values,reset(){}};run('submit({preventDefault(){},target:formValues})');}
 };
}

test('portfolio entry uses v32 while the prior v31 reference and legacy entry remain available',()=>{
 const entry=fs.readFileSync(path.join(root,'rt-studio/index.html'),'utf8');
 assert.match(entry,/review-v32\/rt-studio-v32-auth\.html/);
 assert(fs.existsSync(path.join(root,'rt-studio/legacy-index.html')));
 const site=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(site,/href=["'](?:\.\/)?rt-studio\//);
 for(const file of ['rt-studio-v31-auth.html','rt-studio-v31-roles.html']){
  const html=read(file);
  for(const [,ref]of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){
   if(/^(?:https?:|#)/.test(ref))continue;
   assert(fs.existsSync(path.resolve(studio,ref.split('?')[0])),`${file}: missing ${ref}`);
  }
 }
 for(const asset of ['rt-studio-v19-light-exploratory.png','rt-studio-v25-concept-square.png','rt-studio-v25-existing-portrait.png'])assert(fs.statSync(path.join(studio,asset)).size>0);
});

test('all five public demo accounts route to their corresponding dashboard',()=>{
 const expected={reza:'owner',sepideh:'manager',elaheh:'employee',hermidas:'client',accountant:'accountant'};
 for(const [username,role]of Object.entries(expected)){
  const f=fixture({auth:true});
  f.authSubmit({username,password:f.run('samplePassword')});
  assert.equal(f.context.location.href,`rt-studio-v31-roles.html?role=${role}`);
  const dashboard=fixture({role});assert.equal(dashboard.run('state.role'),role);
 }
 const f=fixture({auth:true});f.authSubmit({username:'wrong.user',password:'wrong'});
 assert.equal(f.context.location.href,'');assert.match(f.node('#error').textContent,/نام کاربری یا رمز عبور/);
});

test('registration remains pending and never grants a chosen role',()=>{
 const f=fixture({auth:true});f.run("render('signup')");
 const html=f.node('#card').innerHTML;
 assert.equal((html.match(/<input\b/g)||[]).length,4);
 assert.doesNotMatch(html,/<select\b/);
 f.authSubmit({first:'کاربر',last:'آزمایشی',username:'review.person',password:'a long test passphrase',role:'owner'});
 assert.match(f.node('#card').innerHTML,/در انتظار فعال‌سازی/);assert.equal(f.context.location.href,'');
});

test('role scopes restrict projects, employee rooms and financial information in the preview',()=>{
 const f=fixture();
 for(const [role,count]of Object.entries({owner:4,manager:2,employee:1,client:1,accountant:4})){
  f.changeRole(role);assert.equal(f.run('visibleProjects().length'),count);
 }
 f.changeRole('employee');assert.equal(f.run('visibleRooms().join()'),'lobby');assert.equal(f.run('financial()'),false);
 f.run("changeContext('l')");assert.equal(f.run('state.project'),null);
 f.run("assigned='دیگر' ");assert.equal(f.run('visibleProjects().length'),0);
 f.changeRole('accountant');assert.equal(f.run('visibleRooms().length'),0);assert.equal(f.run("canMedia('render05')"),false);
 f.changeRole('manager');assert.equal(f.run('financial()'),false);
});

test('new employee output stays private until internal approval and explicit publication',async()=>{
 const f=fixture({role:'employee'});f.run("changeContext('h','lobby')");
 await f.click('upload-output');await f.submit({file:{name:'demo.png',size:10,type:'image/png'},note:'نسخهٔ آزمایشی'});
 assert.equal(f.run('versions[0].id'),'render08');
 f.changeRole('client');assert.equal(f.run("canMedia('render08')"),false);
 f.changeRole('manager');await f.click('publish','render08');assert.equal(f.run('versions[0].published'),false);
 await f.click('review','render08');await f.submit({decision:'approved',note:'بررسی شد'});
 assert.equal(f.run('versions[0].review'),'approved');assert.equal(f.run('versions[0].published'),false);
 await f.click('publish','render08');f.changeRole('client');assert.equal(f.run("canMedia('render08')"),true);
 await f.click('client-revise','render08');await f.submit({note:'اصلاح نور'});
 assert.equal(f.run('versions[0].decision'),'revision');assert.equal(f.run("versions.find(v=>v.id==='render05').decision"),undefined);
 f.changeRole('manager');await f.click('review','render08');await f.submit({decision:'revision',note:'بازنویسی'});
 assert.match(f.node('#form-error').textContent,/بازنویسی نمی‌شود/);assert.equal(f.run('versions[0].review'),'approved');
});

test('client receipts require a separate accountant decision and reconciliation reference',async()=>{
 const f=fixture({role:'client'});f.run("changeContext('h','lobby')");
 await f.click('receipt');await f.submit({file:{name:'receipt.png',size:10,type:'image/png'},reference:'DEMO-123'});
 assert.equal(f.run('invoice.verified'),false);
 f.changeRole('accountant');await f.click('verify-payment');await f.submit({note:''});
 assert.equal(f.run('invoice.verified'),false);assert.match(f.node('#form-error').textContent,/مرجع تطبیق/);
 await f.submit({note:'TEST-LEDGER-001',verified:'on'});assert.equal(f.run('invoice.verified'),true);
 assert.equal(f.run("versions.find(v=>v.id==='render07').review"),'pending');
});

test('channel switches clear draft attachments and client chat blocks private versions',async()=>{
 const f=fixture({role:'manager'});f.run("changeContext('h','lobby');attach('concept03')");
 assert.equal(f.run('state.draft.id'),'concept03');await f.click('channel','client');assert.equal(f.run('state.draft'),null);
 f.run("attach('render07')");assert.equal(f.run('state.draft'),null);
 f.run("state.draft={id:'render07',channel:'client'};sendMessage()");
 assert.equal(f.run('(messages[key()]||[]).length'),0);
});

test('all 135 sequential hero frames remain available in every responsive variant',()=>{
 const context=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(path.join(root,'hero-config.js'),'utf8'),context);
 const config=context.window.HERO_CONFIG;assert.equal(config.count,135);
 for(const variant of Object.keys(config.variants))for(let frame=1;frame<=config.count;frame++){
  const name=`frame_${String(frame).padStart(4,'0')}.webp`;
  assert(fs.statSync(path.join(root,'media/hero-new',variant,name)).size>0,`${variant}/${name}`);
 }
});
