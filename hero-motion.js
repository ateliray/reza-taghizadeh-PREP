(function(root){
 'use strict';
 // Velocity eases to zero with a smoothstep curve over one and a half seconds.
 // Its integral moves the playhead; bounded lead prevents a long wheel queue.
 class HeroMotion{
  constructor(count){this.count=count;this.maxSpeed=24;this.duration=1500;this.reset(1);}
  reset(position){this.position=position;this.velocity=0;this.lastInput=-Infinity;this.lastSample=0;}
  curve(u){u=Math.max(0,Math.min(1,u));return 1-3*u*u+2*u*u*u;}
  integral(u){u=Math.max(0,Math.min(1,u));return u-u*u*u+.5*u*u*u*u;}
  sample(time,shown){
   const start=(this.lastSample-this.lastInput)/this.duration,end=(time-this.lastInput)/this.duration;
   if(this.velocity&&Number.isFinite(start))this.position+=this.velocity*this.duration/1000*(this.integral(end)-this.integral(start));
   this.lastSample=time;
   // Drop unrendered scroll demand, never actual source frames.
   this.position=Math.max(1,Math.min(this.count,Math.max(shown-1.25,Math.min(shown+1.25,this.position))));
   const speed=this.velocity*this.curve(end),moving=Math.abs(speed)>.001;
   if(end>=1)this.velocity=0;
   return {position:this.position,speed,moving};
  }
  pulse(delta,time,shown){
   if(!delta)return;
   const old=this.sample(time,shown),gap=time-this.lastInput;
   const measured=Math.sign(delta)*Math.min(this.maxSpeed,Math.abs(delta)*1000/Math.max(16,Math.min(80,gap)));
   if(old.speed&&Math.sign(old.speed)!==Math.sign(measured))this.position=shown;
   this.velocity=Math.sign(old.speed)===Math.sign(measured)?old.speed*.25+measured*.75:measured;
   this.lastInput=time;this.lastSample=time;
  }
 }
 root.HeroMotion=HeroMotion;
})(typeof window==='undefined'?globalThis:window);
