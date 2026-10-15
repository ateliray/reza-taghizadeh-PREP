import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
function fixture(extra={}){
 let now=0;const pending=[],timers=new Map();let timerId=0;
 class Image {
  naturalWidth=960;naturalHeight=540;
  set src(value){this.url=value;if(value)pending.push(this);}
  get src(){return this.url;}
  decode(){return this.decodePromise||Promise.resolve();}
 }
 const ctx={Image,performance:{now:()=>now},setTimeout:(f,delay)=>{const id=++timerId;timers.set(id,{f,at:now+delay});return id;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(fs.readFileSync(new URL('../hero-sequence.js',import.meta.url),'utf8'),ctx);
 const loader=ctx.RTHero.create({total:750,srcFor:n=>'preview-'+n,originalFor:n=>'original-'+n,byteBudget:32*1024*1024,now:()=>now,...extra});
 async function finish(ok=true){const img=pending.shift();assert.ok(img);if(!img.url)return img;now+=100;if(img.url.startsWith('original')){img.naturalWidth=1920;img.naturalHeight=1080;}if(ok)await img.onload();else img.onerror();return img;}
 async function drain(){for(let n=0;pending.length&&n<100;n++)await finish();assert.equal(pending.length,0,'queue must settle without eviction/reload loop');}
 function tick(ms){now+=ms;for(const [id,timer]of[...timers])if(timer.at<=now){timers.delete(id);timer.f();}}
 return{loader,pending,finish,drain,tick};
}
test('decoded readiness: downloaded but undecoded frame is never displayed',async()=>{
 const f=fixture();f.loader.plan(1);let resolve;f.pending[0].decodePromise=new Promise(r=>resolve=r);
 const done=f.finish();assert.equal(f.loader.nearest(1),null);resolve();await done;assert.equal(f.loader.nearest(1).id,1);f.loader.dispose();
});
test('direction changes prioritize the current target and reverse look-ahead',async()=>{
 const f=fixture();f.loader.plan(500);const stale=f.pending[0];f.loader.plan(200);assert.equal(stale.src,'');assert.equal(f.pending.filter(img=>img.src)[0].src,'preview-200');
 assert.equal(f.loader.stats().direction,-1);await f.drain();assert.ok(f.loader.nearest(199));f.loader.dispose();
});
test('cache stays within decoded byte budget and settles after forward and reverse jumps',async()=>{
 const f=fixture();for(const target of[1,300,750,400,10]){f.loader.plan(target);await f.drain();assert.ok(f.loader.stats().decodedBytes<=32*1024*1024);assert.equal(f.loader.nearest(target).id,target);}f.loader.dispose();
});
test('original quality only requested while idle and cannot override a different current frame',async()=>{
 const f=fixture();f.loader.plan(100);await f.drain();assert.equal(f.loader.nearest(100).quality,'preview');
 f.loader.plan(100,{moving:false});assert.ok(f.pending.some(x=>x.src==='original-100'));await f.drain();assert.equal(f.loader.nearest(100).quality,'original');
 f.loader.plan(300);await f.drain();assert.equal(f.loader.nearest(300).id,300);f.loader.dispose();
});
test('save-data skips idle originals; leaving viewport stops new requests',async()=>{
 const f=fixture({saveData:true});f.loader.plan(1,{moving:false});await f.drain();assert.equal(f.loader.nearest(1).quality,'preview');
 f.loader.plan(500);f.loader.plan(500,{active:false});while(f.pending.length)await f.finish();assert.equal(f.loader.stats().inFlight,0);assert.equal(f.loader.stats().queued,0);f.loader.dispose();
});
test('broken previews retry then fall back to the original; attempts are bounded',async()=>{
 const f=fixture();f.loader.plan(1);let failures=0,sawFallback=false;
 for(let round=0;round<8;round++){while(f.pending.length){const src=f.pending[0].src;if(src==='preview-1'){failures++;await f.finish(false);}else{if(src==='original-1')sawFallback=true;await f.finish();}}f.tick(4000);}
 assert.equal(failures,2);assert.equal(sawFallback,true);assert.equal(f.loader.nearest(1).id,1);f.loader.dispose();
});
test('slow requests time out instead of occupying the queue forever',()=>{
 const f=fixture({timeoutMs:500});f.loader.plan(1);const first=f.pending[0];f.tick(600);assert.equal(first.src,'');f.loader.dispose();assert.equal(f.loader.stats().inFlight,0);
});