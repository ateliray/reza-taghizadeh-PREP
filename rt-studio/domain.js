// Shared, deterministic business rules. The same module runs in the trusted Edge Function.
export const phases = ['BASE', 'AI', '3D', 'CAD'];
export const phaseNames = { BASE: 'مدارک و مدل پایه', AI: 'کانسپت AI', '3D': 'مدل‌سازی و رندر', CAD: 'نقشه‌های CAD' };
export const roles = { owner: 'مالک و طراح', manager: 'مدیر داخلی', worker: 'طراح', finance: 'مسئول مالی', client: 'کارفرما' };
export const team = [
  { id:'reza', name:'رضا تقی‌زاده', role:'owner', skills:[], active:true },
  { id:'sepideh', name:'سپیده گردون زاده', role:'manager', skills:[], active:true },
  { id:'asal', name:'عسل تقی زاده', role:'worker', skills:['AI'], active:true },
  { id:'elahe', name:'الهه امیری', role:'worker', skills:['3D','CAD'], active:true },
  { id:'arezoo', name:'آرزو زارعی', role:'worker', skills:['3D','CAD'], active:true },
  { id:'niloofar', name:'نیلوفر مشیری', role:'worker', skills:['3D'], active:true },
  { id:'finance', name:'مسئول مالی نمونه', role:'finance', skills:[], active:true },
  { id:'client', name:'کارفرمای نمونه', role:'client', skills:[], active:true }
];
const fail = message => { throw new Error(message); };
const must = (test, message='اجازه انجام این کار را ندارید.') => { if (!test) fail(message); };
const text = (v, max=500) => { must(typeof v === 'string' && v.trim().length > 0 && v.length <= max, 'متن معتبر وارد کنید.'); return v.trim(); };
const money = v => { must(Number.isSafeInteger(v) && v >= 0 && v <= 1e12,'مبلغ باید عدد صحیح معتبر به تومان باشد.'); return v; };
const date = v => { must(/^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)), 'تاریخ معتبر وارد کنید.'); return v; };
export const management = u => ['owner','manager'].includes(u?.role);
export const financial = u => ['owner','finance'].includes(u?.role);
export function allTasks(s) { return s.projects.flatMap(p=>p.spaces.flatMap(space=>space.tasks.map(t=>({ ...t, projectId:p.id, projectName:p.name, spaceId:space.id, spaceName:space.name })))); }
export function paid(s,t) { return t.received ?? s.receipts.filter(r=>r.taskId===t.id && r.status==='confirmed').reduce((n,r)=>n+r.amount,0); }
export function gates(s,t) { return { delivered:!!t.output, internal:!!t.internal, client:t.phase==='BASE'||!!t.client, finance:t.financialCleared ?? paid(s,t)>=t.amount }; }
export function complete(s,t) { const g=gates(s,t); return !t.blocked&&g.delivered&&g.internal&&g.client&&g.finance; }
export function status(s,t) {
  if(t.blocked) return {label:'متوقف؛ نیازمند پیگیری',kind:'danger'};
  if(complete(s,t)) return {label:'تکمیل‌شده',kind:'success'};
  if(t.state==='locked') return {label:'منتظر پیش‌نیاز',kind:'muted'};
  if(t.state==='revision') return {label:'نیازمند اصلاح',kind:'danger'};
  if(!t.assignee) return {label:'منتظر تعیین مسئول',kind:'warning'};
  if(!t.output) return {label:t.state==='working'?'در حال انجام':'آماده شروع',kind:t.state==='working'?'info':'success'};
  if(!t.internal) return {label:t.phase==='AI'?'منتظر تأیید رضا':'منتظر تأیید مدیر داخلی',kind:'warning'};
  if(t.phase!=='BASE'&&!t.published) return {label:'آماده ارائه به کارفرما',kind:'info'};
  if(t.phase!=='BASE'&&!t.client) return {label:'منتظر تأیید کارفرما',kind:'warning'};
  return {label:s.receipts.some(r=>r.taskId===t.id&&r.status==='pending')?'منتظر بررسی مالی':'منتظر دریافت وجه',kind:'warning'};
}
export function makeSpace(id,name,start,due,assignments={},amounts={}) {
  return {id,name,start,due,tasks:phases.map((phase,i)=>({ id:id+'-'+phase,phase,assignee:assignments[phase]||null,start,due,amount:amounts[phase]||0,state:i?'locked':'ready',version:1,output:null,internal:null,published:null,client:null,preview:null,blocked:null,history:[],released:null }))};
}
export function initialState(demo=false) {
  const s={schema:1,members:structuredClone(team),projects:[],receipts:[],expenses:[],messages:[],events:[],settings:{managerCanManageTeam:false},processed:[]};
  if(!demo) { s.members=s.members.filter(m=>!['finance','client'].includes(m.id));return s; }
  const today=new Date(); const day=n=>new Date(today.getTime()+n*86400000).toISOString().slice(0,10);
  s.projects=[{id:'lavasan',name:'ویلای لواسان',clientId:'client',location:'لواسان، تهران',brief:'بازطراحی فضاهای داخلی با متریال طبیعی، نور گرم و خطوط آرام.',start:day(-5),due:day(24),budget:480000000,cover:0,spaces:[makeSpace('living','سالن پذیرایی',day(-5),day(10),{AI:'asal','3D':'elahe',CAD:'elahe'}),makeSpace('master','اتاق مستر',day(-4),day(15),{AI:'asal','3D':'arezoo',CAD:'arezoo'}),makeSpace('kitchen','آشپزخانه',day(-4),day(20),{AI:'asal','3D':'elahe',CAD:'elahe'}),makeSpace('facade','نما',day(-5),day(24),{AI:'asal','3D':'niloofar',CAD:'elahe'})]},
    {id:'garden',name:'ویلای باغ سرو',clientId:'client',location:'کردان، البرز',brief:'طراحی ویلای معاصر با پیوند فضای داخل و باغ.',start:day(0),due:day(40),budget:320000000,cover:1,spaces:[makeSpace('gardenhall','فضای نشیمن',day(0),day(25),{AI:'asal','3D':'arezoo',CAD:'arezoo'})]}];
  const stamp={actor:'sepideh',at:today.toISOString(),version:1};
  for(const [i,space] of s.projects[0].spaces.entries()) {
    const stop=[1,2,2,2][i];
    for(let j=0;j<=stop;j++) {const t=space.tasks[j];t.state='working';if(j<stop||i!==1){t.state='review';t.output={name:'خروجی نمونه — برای آزمون فایل خود را بارگذاری کنید',demo:true};t.internal=j===1?{...stamp,actor:'reza'}:stamp;t.client=stamp;t.published=stamp;t.preview={...t.output};}}
    const t=space.tasks[stop]; if(i===0) {t.internal=null;t.client=null;t.published=null;} if(i===2) t.client=null;
    if(i===3){t.amount=45000000;s.receipts.push({id:'sample-receipt',taskId:t.id,projectId:'lavasan',amount:45000000,reference:'رسید نمونه ۱۰۴۲',status:'pending',actor:'client',at:today.toISOString()});}
  }
  s.events=[{id:'welcome',at:today.toISOString(),actor:'sepideh',label:'محیط آزمایشی آتلیه آماده است',projectId:null}];return s;
}
export function projectAccess(s,u,p) { return management(u)||u.role==='finance'||(u.role==='client'?p.clientId===u.id:p.spaces.some(sp=>sp.tasks.some(t=>t.assignee===u.id))); }
export function scoped(s,u) {
  must(u?.active);const out=structuredClone(s);delete out.processed;
  out.projects=out.projects.filter(p=>projectAccess(s,u,p));const pids=new Set(out.projects.map(p=>p.id));
  out.receipts=out.receipts.filter(r=>pids.has(r.projectId)&&(management(u)||u.role==='finance'||u.role==='client'));
  out.expenses=out.expenses.filter(e=>management(u)||u.role==='finance'||e.memberId===u.id);
  out.messages=out.messages.filter(m=>pids.has(m.projectId)&&(u.role!=='client'||m.audience==='client'));
  out.events=out.events.filter(e=>u.role!=='client'&&(management(u)||u.role==='finance'||pids.has(e.projectId)));
  out.members=out.members.map(({userId,...m})=>m);
  if(!management(u)&&u.role!=='finance') for(const p of out.projects) {
    if(u.role!=='client')delete p.budget;
    for(const sp of p.spaces)for(const t of sp.tasks){
      t.history=[];t.financialCleared=paid(s,t)>=t.amount;
      if(u.role==='client'){if(t.released)t.finalFile=t.output;t.output=t.output?{name:'خروجی داخلی ثبت شده'}:null;if(!t.published)t.preview=null;}
      else {t.amount=0;t.received=0;if(t.assignee!==u.id){t.output=t.output?{name:'خروجی ثبت شده'}:null;t.preview=null;}}
    }
  }
  return out;
}
export function applyCommand(input,userId,action,args={},context={}) {
  const s=structuredClone(input),u=s.members.find(m=>m.id===userId);must(u?.active,'حساب شما فعال نیست.');
  const at=context.at||new Date().toISOString(),id=context.id||crypto.randomUUID();
  if(s.processed.includes(id))return s;
  const stamp=()=>({actor:u.id,at,version:t?.version||1});
  let p=args.projectId?s.projects.find(p=>p.id===args.projectId):null;
  let sp=p?.spaces.find(sp=>sp.id===args.spaceId),t=sp?.tasks.find(t=>t.id===args.taskId);
  const needTask=()=>{must(p&&sp&&t,'کار موردنظر پیدا نشد.');must(projectAccess(s,u,p));};
  const log=(label)=>s.events.unshift({id,at,actor:u.id,label,projectId:p?.id||null});
  const file=(f,preview=false)=>{must(f&&typeof f.path==='string'&&typeof f.name==='string','یک فایل بارگذاری کنید.');must(context.demo||context.verifiedPaths?.includes(f.path),'فایل بارگذاری‌شده تأیید نشده است.');must(f.path.startsWith(p.id+'/'),'فایل متعلق به این پروژه نیست.');if(preview)must(f.kind==='preview','فقط پیش‌نمایش پردازش‌شده مجاز است.');return {path:f.path,name:text(f.name,200),kind:preview?'preview':f.kind||'original',size:Number(f.size)||0,version:t?.version||1};};
  const assignments=(obj={})=>{for(const [phase,mid]of Object.entries(obj))if(mid){const m=s.members.find(m=>m.id===mid&&m.active);must(m&&(phase==='BASE'||m.skills.includes(phase)||management(m)),'تخصص مسئول با مرحله مطابقت ندارد.');}return obj;};
  switch(action){
    case 'createProject': {
      must(management(u)); const start=date(args.start),due=date(args.due);must(due>=start,'پایان پروژه باید پس از شروع باشد.');
      must(s.members.some(m=>m.id===args.clientId&&m.role==='client'&&m.active),'کارفرمای فعال انتخاب کنید.');
      p={id,name:text(args.name,100),location:text(args.location,150),brief:text(args.brief,3000),clientId:args.clientId,start,due,budget:money(args.budget),cover:s.projects.length%3,spaces:[]};s.projects.push(p);log('ایجاد پروژه «'+p.name+'»');break;
    }
    case 'addSpace': {
      must(management(u)&&p);const start=date(args.start),due=date(args.due);must(due>=start&&start>=p.start&&due<=p.due,'بازه فضا باید داخل زمان پروژه باشد.');
      const amounts={};for(const ph of phases)amounts[ph]=money(Number(args.amounts?.[ph]||0));
      p.spaces.push(makeSpace(id,text(args.name,100),start,due,assignments(args.assignments),amounts));log('افزودن فضای «'+args.name+'»');break;
    }
    case 'assign':needTask();must(management(u));assignments({[t.phase]:args.memberId});must(!t.output,'مسئول خروجی تحویل‌شده قابل تغییر نیست.');t.assignee=args.memberId||null;log('تخصیص '+sp.name+' / '+t.phase);break;
    case 'schedule':needTask();must(management(u));{const start=date(args.start),due=date(args.due);must(due>=start&&start>=sp.start&&due<=sp.due,'زمان مرحله باید داخل بازه فضا باشد.');t.start=start;t.due=due;log('تنظیم زمان '+sp.name+' / '+t.phase);}break;
    case 'start':needTask();must(t.assignee===u.id||management(u));must(['ready','revision'].includes(t.state)&&!t.blocked,'پیش‌نیازها کامل نیستند.');t.state='working';t.startedAt=at;log('شروع '+sp.name+' / '+t.phase);break;
    case 'deliver':needTask();must(t.assignee===u.id||management(u));must(t.state==='working'&&!t.blocked&&!t.output,'ابتدا کار را شروع کنید.');t.output=file(args.file);t.state='review';log('تحویل نسخه '+t.version+' / '+sp.name+' / '+t.phase);break;
    case 'internal':needTask();must(t.phase==='AI'?u.role==='owner':management(u));must(t.output&&!t.internal&&!t.blocked,'خروجی آماده تأیید نیست.');t.internal=stamp();log('تأیید داخلی '+sp.name+' / '+t.phase);break;
    case 'publish':needTask();must(management(u));must(t.phase!=='BASE'&&t.internal&&!t.published&&!t.blocked,'تأیید داخلی لازم است.');t.preview=file(args.file,true);t.published=stamp();log('ارسال پیش‌نمایش نسخه '+t.version+' برای کارفرما');break;
    case 'clientApprove':needTask();must(u.role==='client'&&p.clientId===u.id);must(t.published&&!t.client&&!t.blocked,'نسخه برای تأیید آماده نیست.');t.client=stamp();log('تأیید کارفرما / '+sp.name+' / '+t.phase);break;
    case 'revise': {
      needTask();must(management(u)||(u.role==='client'&&p.clientId===u.id&&t.published));must(t.output,'خروجی وجود ندارد.');must(!t.released,'بسته نهایی تحویل شده؛ تغییر باید در بسته جدید ثبت شود.');
      const next=sp.tasks.slice(sp.tasks.indexOf(t)+1);must(next.every(x=>!x.startedAt&&!x.output),'مرحله بعد شروع شده؛ ابتدا درخواست تغییر و بررسی وابستگی‌ها لازم است.');
      const reason=text(args.reason,1000);t.history.push({version:t.version,output:t.output,internal:t.internal,client:t.client,preview:t.preview,reason,at});t.version++;t.output=null;t.internal=null;t.client=null;t.published=null;t.preview=null;t.state='revision';for(const n of next)n.state='locked';log('درخواست اصلاح: '+reason);break;
    }
    case 'receipt':needTask();must(management(u)||u.role==='finance'||(u.role==='client'&&p.clientId===u.id));must(t.amount>0,'این مرحله مطالبه ندارد.');{const amount=money(args.amount);must(amount>0);const reference=text(args.reference,150);must(!s.receipts.some(r=>r.reference===reference),'این مرجع پرداخت قبلاً ثبت شده است.');s.receipts.push({id,projectId:p.id,taskId:t.id,amount,reference,status:'pending',actor:u.id,at,file:args.file?file(args.file):null});log('ثبت رسید؛ منتظر بررسی مالی');}break;
    case 'confirmReceipt':case 'rejectReceipt': {
      must(financial(u));const r=s.receipts.find(r=>r.id===args.receiptId);must(r&&r.status==='pending','رسید قبلاً بررسی شده است.');r.status=action==='confirmReceipt'?'confirmed':'rejected';r.reviewedBy=u.id;r.reviewedAt=at;r.note=text(args.note||'بررسی و ثبت نتیجه',500);p=s.projects.find(p=>p.id===r.projectId);log(action==='confirmReceipt'?'وصول وجه تأیید شد':'رسید رد شد');break;
    }
    case 'expense':must(financial(u)&&p);must(s.members.some(m=>m.id===args.memberId),'دریافت‌کننده معتبر انتخاب کنید.');s.expenses.push({id,projectId:p.id,memberId:args.memberId,amount:money(args.amount),label:text(args.label,150),due:date(args.due),status:'committed',at});log('ثبت تعهد پرداخت');break;
    case 'payExpense':{must(financial(u));const e=s.expenses.find(e=>e.id===args.expenseId);must(e&&e.status==='committed');e.status='paid';e.reference=text(args.reference,150);e.paidAt=at;e.paidBy=u.id;p=s.projects.find(p=>p.id===e.projectId);log('ثبت پرداخت انجام‌شده');break;}
    case 'message':must(p&&projectAccess(s,u,p));s.messages.push({id,projectId:p.id,actor:u.id,body:text(args.body,3000),audience:u.role==='client'?'client':args.audience==='client'&&management(u)?'client':'internal',at,resolved:false});log('ثبت پیام پروژه');break;
    case 'resolveMessage':{const m=s.messages.find(m=>m.id===args.messageId);must(m&&(management(u)||m.actor===u.id));m.resolved=true;p=s.projects.find(p=>p.id===m.projectId);log('بستن پیگیری');break;}
    case 'block':needTask();must(management(u)||t.assignee===u.id);must(!complete(s,t));t.blocked=text(args.reason,1000);log('ثبت مانع: '+t.blocked);break;
    case 'unblock':needTask();must(management(u));t.blocked=null;log('رفع مانع '+sp.name);break;
    case 'release':needTask();must(management(u));must(t.phase==='CAD'&&sp.tasks.every(x=>complete(s,x))&&!t.released,'تمام تأییدها و وصول‌ها لازم است.');t.released=stamp();log('آزادسازی تحویل نهایی '+sp.name);break;
    case 'permission':must(u.role==='owner');must(typeof args.enabled==='boolean');s.settings.managerCanManageTeam=args.enabled;log('تغییر اختیار مدیریت کارکنان');break;
    case 'memberActive': {const m=s.members.find(m=>m.id===args.memberId);must(m&&!['owner','manager'].includes(m.role),'تنظیم این نقش فقط از راه‌اندازی مدیریت انجام می‌شود.');must(u.role==='owner'||(u.role==='manager'&&s.settings.managerCanManageTeam));must(typeof args.active==='boolean');m.active=args.active;log('تغییر وضعیت همکاری '+m.name);break;}
    default:fail('عملیات ناشناخته است.');
  }
  for(const project of s.projects)for(const space of project.spaces)for(let i=0;i<space.tasks.length;i++){
    const task=space.tasks[i];if(complete(s,task)&&!task.blocked&&i+1<space.tasks.length&&space.tasks[i+1].state==='locked'){space.tasks[i+1].state='ready';s.events.unshift({id:id+'-'+task.id,at,actor:'system',projectId:project.id,label:space.name+' / '+space.tasks[i+1].phase+' آماده شروع شد'});}
  }
  s.processed.push(id);s.processed=s.processed.slice(-1000);return s;
}
