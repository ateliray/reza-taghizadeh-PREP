(function(root){
 'use strict';
 // Anchor the page to its actual position at handoff. A decoded frame may lag
 // native scrolling; that lag must never become a backwards page jump.
 root.heroScrollPosition=function({frame,anchorFrame,anchorY,top,travel,count,direction}){
  const endFrame=direction<0?1:count,endY=direction<0?top:top+travel;
  const span=endFrame-anchorFrame;
  const progress=span?Math.max(0,Math.min(1,(frame-anchorFrame)/span)):1;
  return anchorY+(endY-anchorY)*progress;
 };
})(typeof window==='undefined'?globalThis:window);
