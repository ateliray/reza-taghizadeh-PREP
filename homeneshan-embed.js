/* HomeNeshan Embed 1.2.0 — standalone; no external libraries. */
(() => {
'use strict';
if (window.HomeNeshanEmbed) return;
const projects = Object.freeze({
  paradise:{name:'Paradise',url:'https://homeneshan.com/p/b94a7ead-fe90-4f31-8e20-b031cfa7fd8e'},
  'oak-villa':{name:'Oak Villa',url:'https://homeneshan.com/p/dfc45c75-dd55-42b9-bd09-84d43457d7b9'}
});
const ratio=(430*886/620+160)/430;
let host,root,dialog,stage,canvas,frame,closeButton,notice,message,retry,direct,timer,current,saved,opener;
const fa=()=>/^fa\b/.test(document.documentElement.lang);
const copy=(en,faText)=>fa()?faText:en;
function measure(){
 if(!dialog?.open)return;
 const v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight;
 const mobile=w<=600||(matchMedia('(pointer:coarse)').matches&&Math.min(w,h)<=600);
 const width=Math.min(w,h/ratio),shellWidth=mobile?w:width;
 const gutter=(w-shellWidth)/2;
 dialog.dataset.fullscreen=String(mobile);
 Object.assign(dialog.style,{width:shellWidth+'px',height:h+'px',left:((v?.offsetLeft||0)+gutter)+'px',top:(v?.offsetTop||0)+'px'});
 // The existing tour shell has an 80px top band at its native 430px width.
 closeButton.style.left=((shellWidth-width)/2+Math.min(12,width*.035))+'px';
 closeButton.style.right='auto';
 closeButton.style.top=((h-width*ratio)/2+width*(80/430)+8)+'px';
 Object.assign(canvas.style,{width:width+'px',height:(width*ratio)+'px'});
 if(frame)frame.style.transform='scale('+(width/701)+')';
}
function create(){
 host=document.createElement('div');host.id='homeneshan-embed-host';
 root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{all:initial;font-family:Arial,Tahoma,sans-serif}
 *{box-sizing:border-box}
 dialog{position:fixed;inset:auto;margin:0;padding:0;border:0;max-width:none;max-height:none;background:transparent;color:white;overflow:visible}
 dialog[open]{display:block}
 dialog::backdrop{background:transparent}
 dialog[data-fullscreen="true"]{background:#080808}
 dialog[data-fullscreen="true"]::backdrop{background:#080808}
 .stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
 .canvas{position:relative;direction:ltr;flex:none;background:#000}
 iframe{position:absolute;left:0;right:auto;top:0;width:701px;height:${701*ratio}px;border:0;transform-origin:top left;max-width:none;max-height:none;direction:ltr}
 .close{position:absolute;z-index:3;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));min-width:44px;min-height:44px;padding:6px 12px;font:500 13px/1.4 Arial,Tahoma,sans-serif;border:1px solid #ffffff80;border-radius:6px;background:#000B3De8;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 12px #0005}
 .close svg{width:18px;height:18px;pointer-events:none}
 .close:hover{background:#303030}
 button:focus-visible,a:focus-visible{outline:3px solid #E1A730;outline-offset:2px}
 .notice{position:absolute;z-index:2;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);padding:12px 16px;background:#000B3Df2;border:1px solid #D9D9D9;border-radius:8px;text-align:center;font-size:14px;line-height:1.6}
 .notice p{margin:0}
 .actions{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:8px}
 .actions a,.actions button{font:inherit;color:white;padding:8px 12px;min-height:44px;border:1px solid #D9D9D9;border-radius:4px;background:transparent;cursor:pointer;text-decoration:none}
 [hidden]{display:none!important}
 </style>
 <dialog aria-label="HomeNeshan project viewer">
 <div class="stage"><div class="canvas" dir="ltr"></div></div>
 <button type="button" class="close"></button>
 <div class="notice" role="status" aria-live="polite"><p></p><div class="actions" hidden><button type="button"></button><a target="_blank" rel="noopener noreferrer"></a></div></div>
 </dialog>`;
 document.body.append(host);
 dialog=root.querySelector('dialog');stage=root.querySelector('.stage');canvas=root.querySelector('.canvas');
 closeButton=root.querySelector('.close');notice=root.querySelector('.notice');message=notice.querySelector('p');
 retry=notice.querySelector('button');direct=notice.querySelector('a');
 closeButton.addEventListener('click',close);
 retry.addEventListener('click',load);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('close',()=>{if(!dialog.open)cleanup()});
 // Keep the portfolio's underlying project chooser open on Escape.
 window.addEventListener('keydown',e=>{
   if(dialog.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}
 },true);
 window.addEventListener('resize',measure);
 window.visualViewport?.addEventListener('resize',measure);
 window.visualViewport?.addEventListener('scroll',measure);
}
function slow(){
 message.textContent=copy('Taking longer than expected. Retry or open separately.','بارگیری طول کشیده؛ دوباره امتحان کنید یا جداگانه باز کنید.');
 notice.hidden=false;notice.querySelector('.actions').hidden=false;
}
function load(){
 clearTimeout(timer);frame?.remove();
 notice.hidden=false;notice.querySelector('.actions').hidden=true;
 message.textContent=copy('Opening project…','در حال بازکردن پروژه…');
 const next=document.createElement('iframe');frame=next;
 next.title='HomeNeshan — '+projects[current].name;next.dir='ltr';
 next.allow='autoplay; fullscreen';next.allowFullscreen=true;
 next.referrerPolicy='strict-origin-when-cross-origin';
 next.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox');
 next.addEventListener('load',()=>{
  if(frame!==next)return;
  clearTimeout(timer);notice.hidden=true;
  // A load event is not a guarantee of cross-origin application health.
 });
 next.addEventListener('error',()=>{if(frame===next){clearTimeout(timer);slow()}});
 next.src=projects[current].url;canvas.append(next);measure();
 timer=setTimeout(()=>{if(frame===next)slow()},18000);
}
function cleanup(){
 clearTimeout(timer);frame?.remove();frame=null;
 if(!saved)return;
 const old=saved;saved=null;
 for(const [key,value]of Object.entries(old.styles))document.body.style[key]=value;
 window.scrollTo({left:old.x,top:old.y,behavior:'instant'});
 opener?.focus({preventScroll:true});
}
function close(){if(dialog?.open)dialog.close();cleanup()}
function open(key,trigger=document.activeElement){
 if(!Object.hasOwn(projects,key))return false;
 if(!host)create();
 if(typeof dialog.showModal!=='function'){window.location.href=projects[key].url;return false}
 current=key;
 dialog.dir=fa()?'rtl':'ltr';dialog.setAttribute('aria-label','HomeNeshan — '+projects[key].name);
 closeButton.textContent=copy('Back to website','برگشت به سایت');
 closeButton.setAttribute('aria-label',closeButton.textContent);
 closeButton.title=closeButton.textContent;
 retry.textContent=copy('Try again','تلاش دوباره');
 direct.textContent=copy('Open separately','بازکردن جداگانه');direct.href=projects[key].url;
 if(!dialog.open){
  opener=trigger;
  const styles={};for(const k of ['position','top','left','width','overflow'])styles[k]=document.body.style[k];
  saved={x:scrollX,y:scrollY,styles};
  Object.assign(document.body.style,{position:'fixed',top:-saved.y+'px',left:-saved.x+'px',width:'100%',overflow:'hidden'});
  dialog.showModal();closeButton.focus({preventScroll:true});
 }
 load();return true;
}
document.addEventListener('click',e=>{
 const trigger=e.target.closest?.('[data-homeneshan-project]');
 if(!trigger||trigger.hasAttribute('data-homeneshan-direct')||!Object.hasOwn(projects,trigger.dataset.homeneshanProject))return;
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return;
 e.preventDefault();e.stopImmediatePropagation();open(trigger.dataset.homeneshanProject,trigger);
},true);
window.HomeNeshanEmbed=Object.freeze({open,close,version:'1.2.0'});
})();
