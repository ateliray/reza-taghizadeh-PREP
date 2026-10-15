/* Bounded, demand-driven loading for the portfolio's scroll sequence. */
(function (root) {
  'use strict';
  function create(options) {
    const total=options.total, limit=options.concurrency||3, capacity=options.capacity||32, radius=options.radius||6;
    const entries=new Map(), attempts=new Map(), retryAt=new Map();
    let center=1, active=true, disposed=false, queue=[], inFlight=0, retryTimer=null;
    const clamp=n=>Math.max(1,Math.min(total,Math.round(n)));
    function ordered(n){const ids=[n];for(let d=1;d<=radius;d++){if(n+d<=total)ids.push(n+d);if(n-d>=1)ids.push(n-d);}return ids;}
    function prune(){
      const removable=[...entries].filter(([,e])=>e.state!=='loading').sort((a,b)=>Math.abs(b[0]-center)-Math.abs(a[0]-center));
      while(entries.size>capacity&&removable.length){const [id]=removable.shift();entries.delete(id);}
    }
    function rebuild(){queue=active?ordered(center).filter(id=>!entries.has(id)&&(attempts.get(id)||0)<3):[];}
    function pump(){
      if(disposed||!active)return;
      let waiting=false;
      while(inFlight<limit&&queue.length){
        const index=queue.findIndex(id=>(retryAt.get(id)||0)<=Date.now());
        if(index<0){waiting=true;break;}
        const id=queue.splice(index,1)[0];if(entries.has(id))continue;
        const img=new Image(),entry={image:img,state:'loading',id};entries.set(id,entry);inFlight++;prune();
        attempts.set(id,(attempts.get(id)||0)+1);img.decoding='async';img.fetchPriority=id===center?'high':'low';
        let settled=false;
        function settle(ok){
          if(settled)return;settled=true;inFlight--;img.onload=null;img.onerror=null;
          if(ok){entry.state='loaded';retryAt.delete(id);attempts.delete(id);options.onLoad?.(id,img);}
          else{entries.delete(id);retryAt.set(id,Date.now()+750*(attempts.get(id)||1));options.onError?.(id);}
          prune();rebuild();pump();
        }
        img.onload=()=>settle(img.naturalWidth>0);img.onerror=()=>settle(false);img.src=options.srcFor(id);
      }
      if(waiting&&!retryTimer)retryTimer=setTimeout(()=>{retryTimer=null;pump();},800);
    }
    function plan(n,isActive=true){center=clamp(n);active=isActive;prune();rebuild();pump();}
    function nearest(n){n=clamp(n);const exact=entries.get(n);if(exact?.state==='loaded')return exact;
      let best=null;for(const e of entries.values())if(e.state==='loaded'&&(!best||Math.abs(e.id-n)<Math.abs(best.id-n)))best=e;return best;
    }
    function dispose(){disposed=true;queue=[];if(retryTimer)clearTimeout(retryTimer);entries.clear();}
    plan(1);
    return {plan,nearest,dispose,stats:()=>({cached:entries.size,inFlight,queued:queue.length,center})};
  }
  function watchPageImages(document){
    // Promote real visible images rather than preloading every gallery in memory.
    const retries=new WeakMap();
    function bind(img){
      if(!img.getAttribute('src'))return;img.decoding='async';
      img.addEventListener('error',()=>{
        const n=retries.get(img)||0;if(n>=2)return;retries.set(img,n+1);
        setTimeout(()=>{const src=img.getAttribute('src');if(src&&!img.naturalWidth){img.loading='eager';img.src=src;}},800*(n+1));
      });
    }
    const images=[...document.querySelectorAll('img[loading="lazy"]')];images.forEach(bind);
    if(!('IntersectionObserver' in root)){images.forEach(img=>img.loading='eager');return;}
    const observer=new IntersectionObserver(items=>{
      items.forEach(item=>{if(item.isIntersecting){item.target.loading='eager';item.target.fetchPriority='high';observer.unobserve(item.target);}});
    },{rootMargin:'500px 0px'});
    images.forEach(img=>observer.observe(img));
    const promoteVisible=()=>{for(const img of images){const rect=img.getBoundingClientRect();if(rect.bottom>=0&&rect.top<root.innerHeight+500)img.loading='eager';}};
    document.addEventListener('visibilitychange',promoteVisible);root.addEventListener('pageshow',promoteVisible);promoteVisible();
  }
  root.RTMediaLoader={create,watchPageImages};
})(globalThis);