// Opt-in local QA only; no telemetry leaves the page.
if(new URLSearchParams(location.search).has('scrollqa')){
 const output=document.createElement('output');output.id='scrollQA';output.hidden=true;document.body.append(output);
 const samples=[];let n=0;
 function sample(){
  const canvas=document.querySelector('#heroCanvas');
  samples.push({t:Math.round(performance.now()),y:scrollY,frame:Number(canvas?.dataset.position||1)});
  if(samples.length>360)samples.shift();
  if(++n%6===0)output.textContent=JSON.stringify(samples);
  requestAnimationFrame(sample);
 }
 requestAnimationFrame(sample);
}
