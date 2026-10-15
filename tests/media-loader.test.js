import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
function fixture(){let running=0,peak=0;const pending=[],timers=[];let now=0;
  class FakeImage{naturalWidth=0;set src(value){this.url=value;pending.push(this);running++;peak=Math.max(peak,running);}get src(){return this.url;}}
  const context={Image:FakeImage,Date:{now:()=>now},setTimeout:f=>{timers.push(f);return timers.length;},clearTimeout:()=>{}};
  vm.runInNewContext(fs.readFileSync(new URL('../portfolio-media-loader.js',import.meta.url),'utf8'),context);
  const loader=context.RTMediaLoader.create({total:750,srcFor:n=>'frame-'+n,capacity:20});
  const finish=(ok=true)=>{const img=pending.shift();assert.ok(img);running--;img.naturalWidth=ok?1920:0;ok?img.onload():img.onerror();return img;};
  return {loader,pending,finish,peak:()=>peak,tick:()=>{now+=3000;const tasks=timers.splice(0);tasks.forEach(f=>f());}};
}
test('startup limits requests instead of launching 225',()=>{const f=fixture();assert.equal(f.pending.length,3);assert.equal(f.peak(),3);assert.ok(f.loader.stats().queued<=10);});
test('scroll jumps replace queued work with current target',()=>{const f=fixture();f.loader.plan(600);f.finish();assert.equal(f.pending.at(-1).src,'frame-600');assert.equal(f.peak(),3);});
test('cache remains bounded across the sequence',()=>{const f=fixture();for(let n=1;n<=750;n+=20){f.loader.plan(n);for(let j=0;j<8&&f.pending.length;j++)f.finish();assert.ok(f.loader.stats().cached<=20);}assert.equal(f.peak(),3);});
test('failed frames retry with at most three attempts',()=>{const f=fixture();let failed=0;for(let round=0;round<10;round++){while(f.pending.length){const img=f.pending[0];if(img.src==='frame-1'){f.finish(false);failed++;}else f.finish();}f.tick();}assert.equal(failed,3);assert.equal(f.loader.nearest(1).id,2);});
test('leaving hero stops queued work, reentry prioritizes target',()=>{const f=fixture();f.loader.plan(1,false);while(f.pending.length)f.finish();assert.equal(f.loader.stats().inFlight,0);assert.equal(f.loader.stats().queued,0);f.loader.plan(500,true);assert.equal(f.pending[0].src,'frame-500');});
test('nearest loaded frame can display while exact one is pending',()=>{const f=fixture();f.finish();assert.equal(f.loader.nearest(7).id,1);f.finish();assert.equal(f.loader.nearest(2).id,2);});