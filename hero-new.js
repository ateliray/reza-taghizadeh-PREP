/* All selected source frames are retained. Fetch compressed files once; bound decoded memory. */
(function(root){
 'use strict';
 const count=root.HERO_CONFIG.count;
 const portrait=matchMedia('(orientation: portrait)').matches;
 const variant=portrait?(innerWidth<=600?'mobile':'tablet'):'desktop';
 const cfg=root.HERO_CONFIG.variants[variant];
 const base='media/hero-new/'+variant+'/';
 const maxFps=24,frameInterval=1000/maxFps;
 document.documentElement.dataset.heroVariant=variant;
 const blobs=new Map(),decoded=new Map(),pending=new Map();
 let shown=1,position=1,target=1,direction=1,ready=false,loaded=0,error=null,drawn=0,stalls=0;
 let started=performance.now(),lastTime=0;const history=[];
 const canvas=document.createElement('canvas');canvas.id='heroCanvas';canvas.width=cfg.width;canvas.height=cfg.height;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Reza Taghizadeh at Oak Villa');
 const poster=document.getElementById('frame');poster.after(canvas);const ctx=canvas.getContext('2d',{alpha:false});
 const pad=i=>String(i).padStart(4,'0');
 function record(id){canvas.dataset.frame=String(id);canvas.dataset.sourceFrame=String(count-id+1);poster.dataset.frame=String(id);if(history[history.length-1]!==count-id+1){history.push(count-id+1);if(history.length>400)history.shift();canvas.dataset.history=history.join(',');}}
 function paint(bitmap,id){ctx.globalAlpha=1;ctx.drawImage(bitmap,0,0,cfg.width,cfg.height);drawn++;record(id);}
 function paintPosition(value){
  const lower=Math.floor(value),upper=Math.ceil(value),mix=value-lower;
  const a=decoded.get(lower),b=decoded.get(upper);if(!a||!b)return false;
  ctx.globalAlpha=1;ctx.drawImage(a,0,0,cfg.width,cfg.height);
  if(mix>0){ctx.globalAlpha=mix;ctx.drawImage(b,0,0,cfg.width,cfg.height);ctx.globalAlpha=1;}
  shown=Math.round(value);record(shown);drawn++;canvas.dataset.position=value.toFixed(4);canvas.dataset.blend=mix.toFixed(4);return true;
 }
 function wishes(){const list=[shown];for(let d=1;d<=12;d++){const n=shown+direction*d;if(n>=1&&n<=count)list.push(n);}for(let d=1;d<=3;d++){const n=shown-direction*d;if(n>=1&&n<=count)list.push(n);}return list;}
 function decode(i){
  if(decoded.has(i))return Promise.resolve(decoded.get(i));if(pending.has(i))return pending.get(i);
  const job=createImageBitmap(blobs.get(i)).then(bitmap=>{decoded.set(i,bitmap);return bitmap;}).finally(()=>pending.delete(i));pending.set(i,job);return job;
 }
 function pump(){
  const wanted=new Set(wishes());for(const [id,b]of decoded)if(!wanted.has(id)){b.close();decoded.delete(id);}
  for(const id of wanted){if(pending.size>=3)break;if(!decoded.has(id)&&!pending.has(id))decode(id).catch(()=>{error='decode';});}
 }
 async function prepare(){
  let next=1;await Promise.all(Array.from({length:6},async()=>{while(next<=count){const i=next++;let blob;
   for(let attempt=0;attempt<3;attempt++){try{const r=await fetch(base+'frame_'+pad(count-i+1)+'.webp',{cache:'force-cache'});if(!r.ok)throw Error(r.status);blob=await r.blob();break;}catch(e){if(attempt===2)throw e;}}
   blobs.set(i,blob);loaded++;const bar=document.getElementById('loaderProgress');if(bar)bar.style.width=(loaded/count*95)+'%';
   if(i===1){const bitmap=await decode(1);paint(bitmap,1);}
  }}));
  await Promise.all(Array.from({length:Math.min(10,count)},(_,i)=>decode(i+1)));
  ready=true;lastTime=performance.now();document.documentElement.dataset.heroReady='true';document.documentElement.classList.remove('initialLoadLock');
  document.getElementById('loaderProgress').style.width='100%';document.getElementById('loader').classList.add('loaderDone');
 }
 function tick(next,time,active){
  target=Math.max(1,Math.min(count,next));if(!ready)return {shown,position,ready:false};
  direction=target===position?direction:Math.sign(target-position);pump();
  // Blend adjacent source frames at display refresh rate, while the playhead
  // advances no faster than 24 source frames/sec. Never skip after a long pause.
  const dt=Math.max(0,Math.min(frameInterval,time-lastTime));lastTime=time;
  if(active&&target!==position){
   const value=position+Math.sign(target-position)*Math.min(Math.abs(target-position),maxFps*dt/1000);
   if(paintPosition(value))position=value;else stalls++;
  }
  canvas.dataset.stats=JSON.stringify({variant,count,loaded,shown,position,target,maxFps,interpolation:'adjacent-frame-blend',decoded:decoded.size,stalls,loadMs,error});return {shown,position,ready:true};
 }
 root.HeroSequence={tick,stats:()=>({variant,count,loaded,ready,shown,position,target,maxFps,decoded:decoded.size,decodedBytes:decoded.size*cfg.width*cfg.height*4,stalls,error,drawn,loadMs:ready?loadMs:null})};
 let loadMs=0;prepare().then(()=>{loadMs=Math.round(performance.now()-started);if(location.hash&&location.hash!=='#heroScroll'&&location.hash!=='#about-name-anchor'){document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({block:'start'});}}).catch(e=>{
  error=String(e);const text=document.querySelector('#loader .loaderText');text.textContent=document.documentElement.lang==='fa'?'بارگیری کامل نشد؛ برای تلاش دوباره کلیک کنید.':'Loading failed. Click to retry.';
  document.getElementById('loader').style.cursor='pointer';document.getElementById('loader').onclick=()=>location.reload();
 });
})(window);

