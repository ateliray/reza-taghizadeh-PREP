import { applyCommand, scoped, management, projectAccess } from './domain.js';

class ApiError extends Error { constructor(message,status=400){super(message);this.status=status;} }
const check=(ok,message,status=403)=>{if(!ok)throw new ApiError(message,status);};
const BUCKET='rt-studio-private';
function jpegSize(bytes){
  if(bytes[0]!==255||bytes[1]!==216)return null;
  let i=2;
  while(i+8<bytes.length){if(bytes[i]!==255)return null;const marker=bytes[i+1];i+=2;if(marker===217||marker===218)break;const len=bytes[i]*256+bytes[i+1];if(len<2)return null;if([192,193,194].includes(marker))return {h:bytes[i+3]*256+bytes[i+4],w:bytes[i+5]*256+bytes[i+6]};i+=len;}
  return null;
}
async function boundedBody(request,max){
  check(Number(request.headers.get('content-length')||0)<=max,'فایل بیش از حد بزرگ است.',413);
  const reader=request.body?.getReader();check(reader,'بدنه درخواست خالی است.',400);const parts=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new ApiError('حجم درخواست بیش از حد مجاز است.',413);}parts.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}return bytes;
}
export function createHandler(env,fetcher=fetch){
  async function service(path,options={}){
    const r=await fetcher(env.url+path,{...options,headers:{apikey:env.key,Authorization:'Bearer '+env.key,'Content-Type':'application/json',...options.headers}});
    const result=await r.json().catch(()=>null);if(!r.ok)throw new ApiError('عملیات سرویس انجام نشد. دوباره تلاش کنید.',502);return result;
  }
  const getState=async()=>{const rows=await service('/rest/v1/rt_state?id=eq.1&select=data,version');check(rows?.[0],'دفتر هنوز راه‌اندازی نشده است.',503);return rows[0];};
  const identity=(state,authId)=>{const u=state.members.find(m=>m.userId===authId&&m.active);check(u,'حساب شما به این دفتر دسترسی ندارد.');return u;};
  return async request=>{
    const origin=request.headers.get('origin'),allowed=!origin||env.origins.includes(origin);
    const cors={'Access-Control-Allow-Origin':allowed&&origin?origin:env.origins[0],'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin','Cache-Control':'no-store'};
    const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8'}});
    if(request.method==='OPTIONS')return new Response(null,{status:allowed?204:403,headers:cors});
    try{
      check(allowed,'مبدأ درخواست مجاز نیست.');check(request.method==='POST','روش درخواست مجاز نیست.',405);
      const token=request.headers.get('authorization');check(token?.startsWith('Bearer '),'ابتدا وارد حساب شوید.',401);
      const authResponse=await fetcher(env.url+'/auth/v1/user',{headers:{apikey:env.key,Authorization:token}});check(authResponse.ok,'نشست شما منقضی شده است؛ دوباره وارد شوید.',401);
      const auth=await authResponse.json();check(auth.id,'هویت نامعتبر است.',401);
      let row=await getState(),u=identity(row.data,auth.id);const url=new URL(request.url);
      if(url.searchParams.get('action')==='upload'){
        const pid=url.searchParams.get('projectId'),tid=url.searchParams.get('taskId'),kind=url.searchParams.get('kind'),name=url.searchParams.get('name');
        const p=row.data.projects.find(p=>p.id===pid),t=p?.spaces.flatMap(s=>s.tasks).find(t=>t.id===tid);
        check(p&&t&&projectAccess(row.data,u,p),'پروژه یا کار در دسترس نیست.');check(['original','preview','receipt'].includes(kind),'نوع فایل نامعتبر است.',400);
        if(kind==='preview')check(management(u)&&t.internal&&!t.published,'اجازه انتشار این نسخه وجود ندارد.');
        if(kind==='original')check((management(u)||t.assignee===u.id)&&t.state==='working','فقط مسئول کار فعال می‌تواند خروجی بدهد.');
        if(kind==='receipt')check(management(u)||u.role==='finance'||(u.role==='client'&&p.clientId===u.id),'اجازه ارسال رسید ندارید.');
        check(typeof name==='string'&&name.length>0&&name.length<=200,'نام فایل معتبر نیست.',400);
        const bytes=await boundedBody(request,kind==='preview'?500000:50*1024*1024);check(bytes.length>0,'فایل خالی است.',400);
        if(kind==='preview'){const size=jpegSize(bytes);check(size&&size.w>0&&size.h>0&&Math.max(size.w,size.h)<=1100,'پیش‌نمایش باید تصویر JPEG کوچک‌شده باشد.',400);}
        const path=pid+'/'+crypto.randomUUID(),mime=kind==='preview'?'image/jpeg':'application/octet-stream';
        await service('/storage/v1/object/'+BUCKET+'/'+path,{method:'POST',headers:{'Content-Type':mime,'x-upsert':'false'},body:bytes});
        const file={path,name,kind,size:bytes.length};
        await service('/rest/v1/rt_files',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({...file,project_id:pid,task_id:tid,uploader:u.id,version:t.version})});
        return response({file});
      }
      const bytes=await boundedBody(request,100000);let payload;try{payload=JSON.parse(new TextDecoder().decode(bytes));}catch{throw new ApiError('درخواست نامعتبر است.',400);}
      const {action,args={},requestId}=payload;
      if(action==='read')return response({state:scoped(row.data,u),user:{id:u.id,name:u.name,role:u.role,skills:u.skills,active:u.active},version:row.version});
      if(action==='download'){
        check(typeof args.path==='string','مسیر نامعتبر است.',400);let accessible=false;
        for(const p of row.data.projects){if(!projectAccess(row.data,u,p))continue;
          for(const sp of p.spaces)for(const t of sp.tasks){
            if(u.role==='client')accessible||=(t.published&&t.preview?.path===args.path)||(t.released&&t.output?.path===args.path);
            else if(management(u)||t.assignee===u.id)accessible||=[t.output,t.preview,...t.history.flatMap(h=>[h.output,h.preview])].some(f=>f?.path===args.path);
          }
          if(management(u)||u.role==='finance'||(u.role==='client'&&p.clientId===u.id))accessible||=row.data.receipts.some(r=>r.projectId===p.id&&r.file?.path===args.path);
        }
        check(accessible,'این فایل برای شما منتشر نشده است.');const signed=await service('/storage/v1/object/sign/'+BUCKET+'/'+args.path,{method:'POST',body:JSON.stringify({expiresIn:60})});return response({url:env.url+'/storage/v1'+signed.signedURL});
      }
      check(typeof requestId==='string'&&/^[a-zA-Z0-9-]{10,80}$/.test(requestId),'شناسه عملیات نامعتبر است.',400);
      if(row.data.processed.includes(requestId))return response({state:scoped(row.data,u),user:{id:u.id,name:u.name,role:u.role,skills:u.skills,active:u.active},version:row.version});
      let verifiedPaths=[],uploadedVersion=null;
      if(args.file){const records=await service('/rest/v1/rt_files?path=eq.'+encodeURIComponent(args.file.path)+'&select=*'),f=records?.[0];
        check(f&&f.project_id===args.projectId&&f.task_id===args.taskId&&f.uploader===u.id,'فایل به این کار و کاربر تعلق ندارد.');
        const t=row.data.projects.find(p=>p.id===args.projectId)?.spaces.flatMap(s=>s.tasks).find(t=>t.id===args.taskId);
        check(t&&f.version===t.version,'فایل برای نسخه قدیمی است. دوباره بارگذاری کنید.',409);
        check(f.kind===(action==='publish'?'preview':action==='receipt'?'receipt':'original'),'نوع فایل با عملیات مطابق نیست.');args.file={path:f.path,name:f.name,size:f.size,kind:f.kind};verifiedPaths=[f.path];uploadedVersion=f.version;
      }
      for(let attempt=0;attempt<3;attempt++){
        u=identity(row.data,auth.id);
        if(args.file){const task=row.data.projects.find(p=>p.id===args.projectId)?.spaces.flatMap(s=>s.tasks).find(t=>t.id===args.taskId);check(task&&task.version===uploadedVersion,'نسخه تغییر کرده است؛ دوباره بارگذاری کنید.',409);}
        const next=applyCommand(row.data,u.id,action,args,{id:requestId,verifiedPaths});
        const committed=await service('/rest/v1/rpc/rt_commit',{method:'POST',body:JSON.stringify({expected_version:row.version,new_data:next})});
        if(committed)return response({state:scoped(next,u),user:{id:u.id,name:u.name,role:u.role,skills:u.skills,active:u.active},version:row.version+1});
        row=await getState();
      }
      throw new ApiError('همکار شما هم‌زمان تغییری ثبت کرد. دوباره تلاش کنید.',409);
    }catch(error){return response({error:error instanceof ApiError?error.message:error instanceof Error?error.message:'خطای نامشخص'},error.status||400);}
  };
}
