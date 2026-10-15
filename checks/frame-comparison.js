const $ = id => document.getElementById(id);
let report;
const percentile = (values, fraction) => [...values].sort((a,b) => a-b)[Math.min(values.length-1, Math.floor(values.length*fraction))] || 0;
async function sampleImages(profile, first) {
  const images = new Array(24); let cursor = 0, finished = 0, firstReadyMs;
  const start = performance.now();
  async function worker() {
    while(cursor < images.length) {
      const slot = cursor++, id = first + slot, image = new Image();
      image.decoding = 'async';
      const path = profile === 'original' ? '30fps_webP_small' : `media/hero/${profile}`;
      image.src = `../${path}/frame_${String(id).padStart(4,'0')}.webp`;
      await Promise.race([image.decode(), new Promise((_, reject) => setTimeout(() => reject(new Error('دریافت تصویر بیش از ۴۵ ثانیه طول کشید.')),45000))]);
      images[slot] = {id, key: `${profile}:${id}`, quality:profile, generation:1, image};
      firstReadyMs ??= performance.now()-start;
      $('status').textContent = `آماده‌سازی تصاویر ${++finished} / ${images.length}`;
    }
  }
  await Promise.all([worker(),worker()]);
  return {images, firstReadyMs, allReadyMs:performance.now()-start};
}
function runRenderer(mode, images) {
  const renderer = RTHero.createRenderer($('sample'), {mode});
  return new Promise(resolve => {
    let start, previous; const intervals=[];
    function tick(time) {
      start ??= time;
      if (previous !== undefined) intervals.push(time-previous);
      previous=time;
      const progress=(time-start)/2400;
      const n=Math.round((1-Math.cos(Math.PI*2*Math.min(1,progress)))/2*(images.length-1));
      renderer.draw(images[n]);
      if(progress<1) requestAnimationFrame(tick);
      else {
        const result={mode,p95IntervalMs:percentile(intervals,.95),medianIntervalMs:percentile(intervals,.5),stallsOver50ms:intervals.filter(n=>n>50).length,rafSamples:intervals.length,...renderer.stats()};
        renderer.dispose(); resolve(result);
      }
    }
    requestAnimationFrame(tick);
  });
}
$('run').onclick = async () => {
  $('run').disabled=true; $('download').disabled=true; $('results').textContent='';
  try {
    const profile=$('profile').value, first=Number($('start').value);
    const loaded=await sampleImages(profile,first), runs=[];
    for(const mode of ['img','canvas','canvas','img']) {
      $('status').textContent=`در حال مقایسه: ${mode} — آزمون ${runs.length+1} از ۴`;
      const run=await runRenderer(mode,loaded.images);runs.push(run);
      const tr=document.createElement('tr');
      for(const text of [mode,run.p95IntervalMs.toFixed(2)+' ms',String(run.stallsOver50ms),run.submissionMs.toFixed(2)+' ms']){const td=document.createElement('td');td.textContent=text;tr.append(td);}
      $('results').append(tr);
    }
    report={timestamp:new Date().toISOString(),userAgent:navigator.userAgent,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},profile,first,count:loaded.images.length,firstReadyMs:loaded.firstReadyMs,allReadyMs:loaded.allReadyMs,decodedSampleBytes:loaded.images.reduce((sum,e)=>sum+e.image.naturalWidth*e.image.naturalHeight*4,0),runs};
    $('details').textContent=JSON.stringify(report,null,2);
    $('status').textContent='مقایسه کامل شد؛ هر دو روش با تصاویر یکسان بررسی شدند.';
    $('download').disabled=false;
  } catch(error) {$('status').textContent='آزمون کامل نشد: '+error.message;}
  finally {$('run').disabled=false;}
};
$('download').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='rt-frame-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};