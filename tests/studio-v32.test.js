import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const studio=path.join(root,'rt-studio/review-v32');
const read=name=>fs.readFileSync(path.join(studio,name),'utf8');

// Execute the real demo handlers with minimal nodes. These checks cover state
// and generated content, not browser layout or production authorization.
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
  document:{querySelector:node,querySelectorAll:()=>[],addEventListener:(type,fn)=>(listeners[type]??=[]).push(fn)},
  window:{addEventListener(){}},location:{search:'?role='+role,href:''},
  URLSearchParams,URL:{createObjectURL:()=> 'blob:local-test'},
  FormData:class{constructor(values){this.values=values;}get(key){return this.values[key]??null;}},
  setTimeout:()=>1,clearTimeout(){},console
 });
 const run=code=>vm.runInContext(code,context);
 if(auth){
  for(const [,code]of read('rt-studio-v32-auth.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(code.trim())run(code);
 }else for(const file of ['media.js','avatars.js','roles.js'])run(read(file));
 return {run,node,context,
  changeRole(value){node('#role').onchange({target:{value}});},
  async click(action,id=''){for(const handler of listeners.click||[])await handler({target:{closest:()=>({dataset:{action,id},disabled:false})}});},
  async submit(values){node('#form-error').textContent='';await node('#action-form').onsubmit({preventDefault(){},target:values,submitter:{disabled:false,isConnected:true}});},
  authSubmit(values){context.formValues={...values,reset(){}};run('submit({preventDefault(){},target:formValues})');}
 };
}
const count=(html,re)=>(html.match(re)||[]).length;
const rows=html=>[...html.match(/<tbody>([\s\S]*?)<\/tbody>/)[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([,row])=>[...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(([,text])=>text));

test('v32 entry and runtime dependencies resolve inside the common website',()=>{
 assert.match(fs.readFileSync(path.join(root,'rt-studio/index.html'),'utf8'),/review-v32\/rt-studio-v32-auth\.html/);
 for(const name of ['rt-studio-v32-auth.html','rt-studio-v32-roles.html'])for(const [,ref]of read(name).matchAll(/(?:src|href)=["']([^"']+)["']/g)){
  if(/^(?:https?:|#)/.test(ref))continue;
  assert(fs.existsSync(path.resolve(studio,ref.split('?')[0])),`${name}: missing ${ref}`);
 }
 for(const asset of ['rt-studio-v19-light-exploratory.png','rt-studio-v25-concept-square.png','rt-studio-v25-existing-portrait.png'])assert(fs.statSync(path.join(studio,asset)).size>0);
 assert(fs.existsSync(path.join(studio,'REVIEW.md')));assert(fs.existsSync(path.join(studio,'REVIEW-v31.md')));
});

test('all five v32 demo logins route to their corresponding dashboards',()=>{
 for(const [username,role]of Object.entries({reza:'owner',sepideh:'manager',elaheh:'employee',hermidas:'client',accountant:'accountant'})){
  const f=fixture({auth:true});f.authSubmit({username,password:f.run('samplePassword')});
  assert.equal(f.context.location.href,`rt-studio-v32-roles.html?role=${role}`);
  assert.equal(fixture({role}).run('state.role'),role);
 }
});

test('empty project has one neutral timeline, three folders and twelve undated stages',async()=>{
 const f=fixture();await f.click('project','h');
 let html=f.node('#main').innerHTML;
 assert.equal(count(html,/class="unified-timeline/g),1);assert.equal(count(html,/class="folder-open empty-folder"/g),3);
 assert.match(html,/اطلاعات پروژه/);assert.match(html,/مرحلهٔ جاری هنوز ثبت نشده است/);
 assert.equal(f.run('scheduleModel().at'),null);assert.equal(f.run('scheduleModel().sample'),false);
 await f.click('timeline-details');const details=rows(f.node('#modal-body').innerHTML);assert.equal(details.length,12);
 for(const row of details){assert.deepEqual(row.slice(1),['ثبت نشده','تعیین نشده','ثبت نشده','ثبت نشده']);}
 await f.click('project','l');html=f.node('#main').innerHTML;
 assert.equal(count(html,/class="unified-timeline/g),1);assert.equal(count(html,/class="folder-open empty-folder"/g),3);
 assert.doesNotMatch(f.run('timeline()'),/۰۰۷|بازبینی|مرحلهٔ جاری:|point current/);
});

test('each empty space keeps its four sections without carrying over lobby files or status',async()=>{
 const f=fixture();await f.click('project','h');
 for(const room of ['facade','pool','apt']){
  await f.click('room',room);const html=f.node('#main').innerHTML;
  assert.match(html,/empty-workbench/);
  for(const title of ['اطلاعات فضا','خواسته‌های طراح','خروجی‌های نیرو','تاریخچهٔ طراحی'])assert.equal(count(html,new RegExp(`<h2>${title}</h2>`,'g')),1);
  assert.equal(count(html,/class="folder-open empty-folder"/g),3);assert.doesNotMatch(html,/data-version="render07"/);
  assert.doesNotMatch(f.run('timeline()'),/۰۰۷|point current|point done/);
  await f.click('empty-folder','plans');assert.match(f.node('#modal-body').innerHTML,/هنوز فایلی/);assert.doesNotMatch(f.node('#modal-body').innerHTML,/<img\b/);
  await f.click('tab','files');assert.doesNotMatch(f.node('#main').innerHTML,/LOBBY|data-id="render07"|data-id="concept03"/);
  await f.click('timeline-details');for(const row of rows(f.node('#modal-body').innerHTML))assert.deepEqual(row.slice(1),['ثبت نشده','تعیین نشده','ثبت نشده','ثبت نشده']);
 }
});

test('populated lobby keeps history and current stage while dates remain independently unregistered',async()=>{
 const f=fixture();await f.click('lobby');const html=f.node('#main').innerHTML;
 assert.match(html,/data-version="render07"/);assert.doesNotMatch(html,/empty-workbench/);
 assert.equal(count(html,/class="unified-timeline/g),1);assert.match(f.run('timeline()'),/۰۰۷/);
 await f.click('timeline-details');const details=rows(f.node('#modal-body').innerHTML);
 assert.equal(details.length,12);assert.equal(details.filter(r=>r[1]==='مرحلهٔ جاری').length,1);
 for(const row of details)assert.deepEqual(row.slice(3),['ثبت نشده','ثبت نشده']);
});

test('client empty views retain only authorized sections and do not duplicate timelines',async()=>{
 const f=fixture({role:'client'});
 assert.equal(count(f.node('#main').innerHTML,/class="unified-timeline/g),1);
 await f.click('project','h');assert.equal(count(f.node('#main').innerHTML,/class="unified-timeline/g),1);
 await f.click('room','pool');const html=f.node('#main').innerHTML;
 assert.match(html,/<h2>نسخه‌های ارائه‌شده<\/h2>/);assert.match(html,/<h2>اطلاعاتی که از شما نیاز داریم<\/h2>/);
 assert.doesNotMatch(html,/<h2>خواسته‌های طراح<\/h2>|<h2>خروجی‌های نیرو<\/h2>|data-version="render07"/);
 await f.click('timeline-details');assert.equal(rows(f.node('#modal-body').innerHTML).length,7);
 f.changeRole('accountant');await f.click('project','h');
 assert.doesNotMatch(f.node('#main').innerHTML,/unified-timeline|empty-information|empty-workbench/);
});

test('v32 role permissions still restrict employee rooms and private versions',async()=>{
 const f=fixture({role:'employee'});await f.click('project','h');await f.click('room','facade');assert.equal(f.run('state.room'),null);
 await f.click('room','lobby');assert.equal(f.run('state.room'),'lobby');assert.equal(f.run('financial()'),false);
 f.changeRole('client');assert.equal(f.run("canMedia('render07')"),false);assert.equal(f.run("canMedia('render05')"),true);
 f.changeRole('accountant');assert.equal(f.run("canMedia('render05')"),false);
});

test('v32 keeps explicit review/publication and version-bound client decisions',async()=>{
 const f=fixture({role:'employee'});await f.click('lobby');await f.click('upload-output');
 await f.submit({file:{name:'review.png',size:10,type:'image/png'},note:'خروجی آزمایشی'});
 assert.equal(f.run('versions[0].id'),'render08');f.changeRole('client');assert.equal(f.run("canMedia('render08')"),false);
 f.changeRole('manager');await f.click('publish','render08');assert.equal(f.run('versions[0].published'),false);
 await f.click('review','render08');await f.submit({decision:'approved',note:'بررسی شد'});assert.equal(f.run('versions[0].published'),false);
 await f.click('publish','render08');f.changeRole('client');assert.equal(f.run("canMedia('render08')"),true);
 await f.click('client-revise','render08');await f.submit({note:'اصلاح نور'});assert.equal(f.run('versions[0].decision'),'revision');
 assert.equal(f.run("versions.find(v=>v.id==='render05').decision"),undefined);
});

test('v32 file attachments remain drafts, channel-isolated and private until published',async()=>{
 const f=fixture({role:'manager'});await f.click('lobby');await f.click('attach','concept03');
 assert.equal(f.run('state.draft.id'),'concept03');assert.equal(f.run('(messages[key()]||[]).length'),0);
 await f.click('channel','client');assert.equal(f.run('state.draft'),null);await f.click('attach','render07');assert.equal(f.run('state.draft'),null);
});

test('v32 receipt upload still needs a separate accountant reconciliation',async()=>{
 const f=fixture({role:'client'});await f.click('lobby');await f.click('receipt');
 await f.submit({file:{name:'receipt.png',size:10,type:'image/png'},reference:'DEMO-123'});assert.equal(f.run('invoice.verified'),false);
 f.changeRole('accountant');await f.click('verify-payment');await f.submit({note:''});assert.equal(f.run('invoice.verified'),false);
 await f.submit({note:'TEST-LEDGER-001',verified:'on'});assert.equal(f.run('invoice.verified'),true);
 assert.equal(f.run("versions.find(v=>v.id==='render07').review"),'pending');
});
