document.querySelectorAll('.hnPhoneLink').forEach(link=>{const device=link.querySelector('.hnDevice');if(!device)return;link.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=link.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;device.style.setProperty('--ry',x*24+'deg');device.style.setProperty('--rx',-y*16+'deg');});link.addEventListener('pointerleave',()=>{device.style.removeProperty('--rx');device.style.removeProperty('--ry');});});


