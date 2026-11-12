(function(root){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 // Pure wheel allocation: page approaches the section while cards ease in,
 // then holds at the section top until the gallery has finished.
 root.projectScrollStep=function({y,top,viewport,delta,target,position,min,max,step}){
  if(!delta)return null;
  const span=viewport*.3,entry=top-span;
  if(delta>0){
   if(y+delta<=entry||y>=top+viewport)return null;
   if(target>=max&&position>=max-.01)return null;
   // Recover a native-scroll overshoot anywhere in the section, not only
   // within one pixel of its top. Input location never defines ownership.
   if(y>top)return {y:top,target:clamp(target+Math.min(delta,step*.65)/step,min,max),phase:'pinned'};
   const start=Math.max(y,entry),remaining=delta-Math.max(0,entry-y);
   const approach=Math.min(Math.max(0,top-start),remaining),nextY=Math.min(top,start+approach);
   const integral=t=>t*t*t-.5*t*t*t*t;
   const a=clamp((start-entry)/span,0,1),b=clamp((nextY-entry)/span,0,1);
   const galleryDelta=span*(integral(b)-integral(a))+(remaining-approach);
   return {y:nextY,target:clamp(target+Math.min(galleryDelta,step*.65)/step,min,max),phase:nextY<top?'entering':'pinned'};
  }
  if(y<entry-1||(y>top&&y+delta>=top))return null;
  if(target<=min&&position<=min+.01)return null;
  const remaining=delta+Math.max(0,y-top);
  return {y:Math.min(y,top),target:clamp(target+Math.max(remaining,-step*.65)/step,min,max),phase:'pinned'};
 };
})(typeof window==='undefined'?globalThis:window);
