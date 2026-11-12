(async()=>{
 'use strict';
 const section=document.getElementById('projects'),stage=document.getElementById('dollyStage'),nav=document.getElementById('dollyNav'),counter=document.getElementById('dollyCounter');
 const response=await fetch('projects.json');if(!response.ok)throw Error('Projects unavailable');
 const projects=await response.json();window.PortfolioProjects=projects;
 const modal=document.getElementById('projectDetailModal'),main=document.getElementById('projectDetailMain'),thumbs=document.getElementById('projectDetailThumbs');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let position=-.15,target=-.15,activeIndex=0,opened=null,returnFocus=null,raf=0,pendingPick=null;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const field=(p,k)=>document.documentElement.lang==='fa'?(p.fa?.[k]||p[k]):p[k];
 const label=(en,fa)=>document.documentElement.lang==='fa'?fa:en;
 const cards=projects.map((p,i)=>{
  const card=document.createElement('button');card.type='button';card.className='dollyCard';card.dataset.project=p.key;
  const img=document.createElement('img');img.src=p.tileCover||p.cover;img.alt=p.title;img.loading=i<3?'eager':'lazy';img.decoding='async';
  const copy=document.createElement('div');copy.className='dollyCopy';
  for(const [cls,key]of [['dollyNo','no'],['dollyTitle','title'],['dollyMeta','meta'],['dollyView','view']]){const e=document.createElement(key==='title'?'h3':'div');e.className=cls;e.dataset.projectField=key;copy.append(e);}
  card.append(img,copy);card.addEventListener('click',()=>pickProject(i,p,card));stage.append(card);
  const button=document.createElement('button');button.type='button';button.textContent=String(i+1).padStart(2,'0');button.addEventListener('click',()=>{
   cancelPick();
   if(reduced.matches){card.scrollIntoView({block:'center'});card.focus();return;}
   target=i;if(!raf)raf=requestAnimationFrame(render);
  });nav.append(button);return card;
 });
 function cancelPick(){pendingPick=null;delete section.dataset.pickingProject;}
 function pickProject(index,project,trigger){
  if(opened)return;
  window.PortfolioNavigation?.cancel();
  cancelPick();
  if(reduced.matches){openProject(project,trigger);return;}
  pendingPick={index,project,trigger,ready:false};
  section.dataset.pickingProject=project.key;
  // Use the existing scroll playhead and transforms, not a separate card zoom.
  target=index;if(!raf)raf=requestAnimationFrame(render);
 }
 function stepSize(){return Math.max(560,innerHeight*.85);}
 let previousPageY=scrollY;
 function resize(){section.style.height='auto';previousPageY=scrollY;read();}
 function read(){
  const y=scrollY,top=y+section.getBoundingClientRect().top,max=Math.max(0,projects.length-1)+.92;
  const entry=top-innerHeight*.3;
  if(y<entry-1&&previousPageY>=entry-1){cancelPick();position=target=-.15;}
  // Also guard native scroll crossings (keyboard, browser momentum, scrollbar).
  // Explicit navigation links retain their ability to go directly to a section.
  if(!reduced.matches&&!opened&&!window.PortfolioNavigation?.active&&previousPageY<=top+1&&y>top+1&&(target<max||position<max-.01)){
   window.scrollTo({top,left:scrollX,behavior:'instant'});section.dataset.scrollPhase='pinned';
  }
  previousPageY=scrollY;if(!raf)raf=requestAnimationFrame(render);
 }
 function travel(delta,event){
  if(reduced.matches||opened||event.defaultPrevented)return;
  const rect=section.getBoundingClientRect();
  const min=-.15,max=Math.max(0,projects.length-1)+.92;
  const next=window.projectScrollStep({y:scrollY,top:scrollY+rect.top,viewport:innerHeight,delta,target,position,min,max,step:stepSize()});
  if(!next)return;
  cancelPick();
  event.preventDefault();target=next.target;
  if(Math.abs(scrollY-next.y)>.01)window.scrollTo({top:next.y,left:scrollX,behavior:'instant'});
  section.dataset.scrollPhase=next.phase;read();
 }
 window.addEventListener('wheel',e=>{if(!e.ctrlKey)travel(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1),e);},{passive:false,capture:true});
 let touchY=0;window.addEventListener('touchstart',e=>{touchY=e.touches[0].clientY;},{passive:true,capture:true});window.addEventListener('touchmove',e=>{const y=e.touches[0].clientY;travel((touchY-y)*2,e);touchY=y;},{passive:false,capture:true});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable=true]')||e.target.closest('button,a'))return;
  const delta=({ArrowDown:90,ArrowUp:-90,PageDown:innerHeight*.8,PageUp:-innerHeight*.8,' ':innerHeight*.8*(e.shiftKey?-1:1)})[e.key];
  if(delta){window.PortfolioNavigation?.cancel();travel(delta,e);}
 },{capture:true});
 function render(){
  raf=0;position+=(target-position)*.12;if(Math.abs(target-position)<.001)position=target;
  if(pendingPick&&reduced.matches)position=target=pendingPick.index;
  activeIndex=clamp(Math.round(position),0,projects.length-1);
  const w=innerWidth,small=w<700;
  cards.forEach((card,i)=>{
   if(reduced.matches){card.style.visibility='visible';card.style.pointerEvents='auto';card.tabIndex=0;return;}
   const depth=position-i,z=depth*800,scale=1000/(1000-z);
   const visible=depth> -3&&depth<1.12;
   const opacity=depth<0?clamp(1+depth/3,0,1):clamp(1-(depth-.45)/.67,0,1);
   const side=i%2===0?-1:1,cardWidth=card.offsetWidth;
   const x=side*cardWidth*(small?.28:.72),y=Math.sin(i*2.3)*cardWidth*.08;
   card.style.transform=`translate(-50%,-50%) translate3d(${x}px,${y}px,${Math.min(920,z)}px)`;
   card.style.opacity=String(opacity);card.style.visibility=visible?'visible':'hidden';card.style.zIndex=String(projects.length-i);
   card.style.pointerEvents=visible?'auto':'none';card.tabIndex=visible?0:-1;
  });
  [...nav.children].forEach((e,i)=>e.setAttribute('aria-current',String(i===activeIndex)));
  counter.textContent=String(activeIndex+1).padStart(2,'0')+' / '+String(projects.length).padStart(2,'0');
  section.dataset.activeProject=projects[activeIndex]?.key||'';
  section.dataset.gallery=JSON.stringify({position,target,entryVisibility:.7});
  if(pendingPick&&position===pendingPick.index){
   if(pendingPick.ready){const pick=pendingPick;cancelPick();openProject(pick.project,pick.trigger);}
   else pendingPick.ready=true; // Paint the card in front before showing its photos.
  }
  if(position!==target||pendingPick)raf=requestAnimationFrame(render);
 }
 function fillModal(p){window.ProjectGallery.setProject(p);}
 function openProject(p,trigger){opened=p;returnFocus=trigger;fillModal(p);modal.classList.add('isOpen');modal.setAttribute('aria-hidden','false');document.documentElement.classList.add('projectModalOpen');modal.querySelector('[data-project-close].projectDetailClose').focus();}
 function close(){modal.classList.remove('isOpen');modal.setAttribute('aria-hidden','true');document.documentElement.classList.remove('projectModalOpen');opened=null;returnFocus?.focus({preventScroll:true});}
 modal.querySelectorAll('[data-project-close]').forEach(e=>e.addEventListener('click',close));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pendingPick){cancelPick();target=position;}});
 document.addEventListener('click',e=>{if(e.target.closest('a[href],#topBtn'))cancelPick();});
 document.addEventListener('keydown',e=>{if(!opened)return;if(e.key==='Escape')close();if(e.key==='Tab'){const els=[...modal.querySelectorAll('button')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.offsetParent!==null&&getComputedStyle(x).visibility!=='hidden'),first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
 function localize(){cards.forEach((card,i)=>{const p=projects[i];for(const e of card.querySelectorAll('[data-project-field]'))e.textContent=e.dataset.projectField==='view'?label('View Project','مشاهده پروژه'):field(p,e.dataset.projectField);card.setAttribute('aria-label',label('Open ','مشاهده ')+field(p,'title'));nav.children[i].setAttribute('aria-label',field(p,'title'));});if(opened)window.ProjectGallery.localize();}
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 addEventListener('scroll',read,{passive:true});addEventListener('resize',resize);reduced.addEventListener('change',resize);localize();resize();
 window.DollyGallery={count:()=>projects.length,stats:()=>({position,target,activeIndex})};
})().catch(e=>{console.error(e);document.getElementById('dollyCounter').textContent='Projects could not load';});
