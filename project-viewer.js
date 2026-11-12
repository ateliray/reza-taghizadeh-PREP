(function(){
 'use strict';
 const modal=document.getElementById('projectDetailModal'),scene=document.getElementById('projectCarousel'),rail=document.getElementById('projectDetailThumbs');
 const previous=document.getElementById('projectPrev'),next=document.getElementById('projectNext'),counter=document.getElementById('projectImageCounter');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let project=null,images=[],cards=[],index=0,wheelSum=0,lastWheel=0,lastTurn=-Infinity,drag=null,blockClick=false;
 const fa=()=>document.documentElement.lang==='fa';
 const text=(en,persian)=>fa()?persian:en;
 const title=()=>fa()?(project?.fa?.title||project?.title):project?.title;
 const open=()=>modal.classList.contains('isOpen');
 function layout(){
  const sizes=cards.map(card=>{const img=card.querySelector('img'),ratio=img.naturalWidth/img.naturalHeight||.75,width=Math.min(560,(scene.clientHeight-32)*ratio,scene.clientWidth*.74);return {width,height:width/ratio};});
  const centers=[];sizes.forEach((size,i)=>centers.push(i?centers[i-1]+sizes[i-1].width/2+26+size.width/2:0));
  cards.forEach((card,i)=>{const distance=i-index,active=distance===0;card.style.width=sizes[i].width+'px';card.style.height=sizes[i].height+'px';card.style.setProperty('--x',(centers[i]-centers[index])+'px');card.style.setProperty('--z',active?'0px':'-75px');card.style.setProperty('--turn',active?'0deg':(distance<0?10:-10)+'deg');card.style.setProperty('--scale',active?'1':'.88');card.classList.toggle('isCurrent',active);card.setAttribute('aria-current',String(active));card.tabIndex=active?0:-1;card.style.visibility=Math.abs(distance)<3?'visible':'hidden';card.style.zIndex=String(10-Math.abs(distance));});
  [...rail.children].forEach((button,i)=>{button.classList.toggle('isActive',i===index);button.setAttribute('aria-current',String(i===index));});
  previous.disabled=index===0;next.disabled=index===images.length-1;
  previous.hidden=next.hidden=images.length<2;
  counter.textContent=String(index+1).padStart(2,'0')+' / '+String(images.length).padStart(2,'0');
  modal.dataset.imageIndex=String(index);modal.dataset.imageCount=String(images.length);
  const selected=rail.children[index];if(selected){const left=selected.offsetLeft-rail.offsetLeft-(rail.clientWidth-selected.offsetWidth)/2;rail.scrollTo({left:Math.max(0,left),behavior:reduced.matches?'instant':'smooth'});}
 }
 function select(value){const selected=Math.max(0,Math.min(images.length-1,value));if(selected===index)return;index=selected;layout();}
 function localize(){
  if(!project)return;
  document.getElementById('projectDetailNo').textContent=fa()?(project.fa?.no||project.no):project.no;
  document.getElementById('projectDetailTitle').textContent=title();
  const description=fa()?(project.fa?.desc||project.desc):project.desc;
  const full=document.createElement('span'),short=document.createElement('span');full.className='galleryDescriptionFull';short.className='galleryDescriptionShort';full.textContent=description;short.textContent=description.match(/^.*?[.!?؟](?:\s|$)/)?.[0].trim()||description;document.getElementById('projectDetailDesc').replaceChildren(full,short);
  document.getElementById('projectGalleryHelp').textContent=text('Scroll or drag to browse images. Click outside to return.','برای دیدن عکس‌ها اسکرول کنید یا بکشید. برای بازگشت، بیرون کادر کلیک کنید.');
  previous.setAttribute('aria-label',text('Previous image','عکس قبلی'));next.setAttribute('aria-label',text('Next image','عکس بعدی'));
  modal.querySelector('.projectDetailClose').setAttribute('aria-label',text('Close project gallery','بستن گالری پروژه'));
  cards.forEach((card,i)=>{const label=text('Image ','عکس ')+(i+1)+' — '+title();card.setAttribute('aria-label',label);card.querySelector('img').alt=label;rail.children[i].setAttribute('aria-label',text('Show image ','نمایش عکس ')+(i+1));});
 }
 function setProject(p){
  project=p;images=p.images?.length?p.images:[p.cover];index=0;wheelSum=0;lastTurn=-Infinity;drag=null;blockClick=false;
  scene.replaceChildren();rail.replaceChildren();
  cards=images.map((src,i)=>{
   const card=document.createElement('button');card.type='button';card.className='lenticularCard';
   const img=document.createElement('img');img.src=src;img.draggable=false;img.decoding='async';img.addEventListener('load',layout);
   const ribs=document.createElement('span');ribs.className='lensRibs';ribs.setAttribute('aria-hidden','true');
   const shine=document.createElement('span');shine.className='lensShine';shine.setAttribute('aria-hidden','true');
   card.append(img,ribs,shine);card.addEventListener('click',e=>{if(blockClick){e.preventDefault();return;}select(i);});
   card.addEventListener('pointermove',e=>{if(drag||reduced.matches||e.pointerType==='touch'||i!==index)return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5;card.style.setProperty('--hover-turn',x*18+'deg');card.style.setProperty('--shine',x*60+'%');});
   card.addEventListener('pointerleave',()=>card.style.removeProperty('--hover-turn'));
   scene.append(card);
   const thumb=document.createElement('button');thumb.type='button';const small=document.createElement('img');small.src=src;small.alt='';small.draggable=false;thumb.append(small);thumb.addEventListener('click',()=>select(i));rail.append(thumb);
   return card;
  });
  localize();layout();
 }
 previous.addEventListener('click',()=>select(index-1));next.addEventListener('click',()=>select(index+1));
 scene.addEventListener('wheel',e=>{
  if(!open()||e.ctrlKey)return;e.preventDefault();e.stopPropagation();
  const now=performance.now();if(now-lastWheel>180)wheelSum=0;lastWheel=now;
  if(now-lastTurn<260)return;
  const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?scene.clientWidth:1);
  if(Math.sign(wheelSum)!==Math.sign(delta))wheelSum=0;wheelSum+=delta;
  if(Math.abs(wheelSum)>=55){select(index+Math.sign(wheelSum));wheelSum=0;lastTurn=now;}
 },{passive:false});
 scene.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};blockClick=false;scene.setPointerCapture(e.pointerId);});
 scene.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)){blockClick=true;select(index+(dx<0?1:-1));setTimeout(()=>{blockClick=false;},0);}else{const card=document.elementFromPoint(e.clientX,e.clientY)?.closest('.lenticularCard');if(card){select(cards.indexOf(card));}}});
 scene.addEventListener('pointercancel',()=>{drag=null;});
 modal.addEventListener('keydown',e=>{if(!open())return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();select(index+(e.key==='ArrowRight'?1:-1));}});
 new ResizeObserver(layout).observe(scene);
 window.ProjectGallery={setProject,localize};
})();
