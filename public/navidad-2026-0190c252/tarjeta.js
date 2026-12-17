(function(){
  var stage=document.getElementById('stage'),cam=document.getElementById('cam'),scene=document.getElementById('scene'),
      snow=document.getElementById('snow'),btn=document.getElementById('toggle');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)');
  var open=false,t=0,last=0,raf=0,yawOff=0,pitchOff=0,drag=null,sway=0;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
  function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}

  // nieve
  for(var i=0;i<44;i++){
    var f=document.createElement('i'),r=Math.random;
    f.style.cssText='--x:'+(r()*100).toFixed(1)+'%;--z:'+(1.5+r()*3).toFixed(1)+'px;--op:'+(.2+r()*.5).toFixed(2)+
      ';--t:'+(9+r()*10).toFixed(1)+'s;--dl:-'+(r()*19).toFixed(1)+'s;--dx:'+(r()*60-30).toFixed(0)+'px';
    if(reduce.matches)f.style.top=(r()*100).toFixed(1)+'%';
    snow.appendChild(f);
  }

  function fit(){
    var b=stage.getBoundingClientRect();
    cam.style.setProperty('--s',clamp(Math.min(b.width/780,b.height/720),.3,1.5).toFixed(3));
    snow.style.setProperty('--fh',innerHeight+'px');
  }
  if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);else addEventListener('resize',fit);
  fit();

  function draw(now){
    var e=ease(t),phi=3+87*e;
    var pitch=clamp(54-35*e+pitchOff,12,72);
    var yaw=-12+5*e+yawOff+sway*4*Math.sin(now/2300);
    scene.style.transform='translateZ(-200px) translateY('+(-210+338*e).toFixed(1)+'px) rotateX('+(-pitch).toFixed(2)+'deg) rotateY('+yaw.toFixed(2)+'deg)';
    scene.style.setProperty('--a',(phi-90).toFixed(2)+'deg');
    scene.style.setProperty('--o',e.toFixed(3));
  }
  function frame(now){
    raf=0;
    var dt=Math.min(50,now-(last||now));last=now;
    var goal=open?1:0;
    if(t!==goal){
      t=reduce.matches?goal:(goal>t?Math.min(1,t+dt/2600):Math.max(0,t-dt/1900));
      if(!drag){yawOff*=.93;pitchOff*=.93}
      if(t===1)document.body.classList.add('is-open');
    }
    var wantSway=(open&&t===1&&!drag&&!reduce.matches)?1:0;
    sway+=(wantSway-sway)*Math.min(1,dt/500);
    draw(now);
    if(t!==goal||drag||(open&&!reduce.matches)||sway>.01)schedule();else last=0;
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(frame)}
  function toggle(){
    open=!open;
    btn.textContent=open?'Cerrar la tarjeta':'Abrir la tarjeta';
    if(!open)document.body.classList.remove('is-open');
    schedule();
  }
  btn.addEventListener('click',toggle);

  stage.addEventListener('pointerdown',function(ev){
    if(ev.button)return;
    drag={x:ev.clientX,y:ev.clientY,moved:false};
    try{stage.setPointerCapture(ev.pointerId)}catch(_){}
  });
  stage.addEventListener('pointermove',function(ev){
    if(!drag)return;
    var dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
    if(!drag.moved&&Math.sqrt(dx*dx+dy*dy)<6)return;
    drag.moved=true;drag.x=ev.clientX;drag.y=ev.clientY;
    yawOff=clamp(yawOff+dx*.3,-45,45);
    pitchOff=clamp(pitchOff+dy*.25,-40,40);
    schedule();
  });
  function end(ev){
    if(!drag)return;
    var moved=drag.moved;drag=null;
    if(!moved&&ev.type==='pointerup')toggle();
    schedule();
  }
  stage.addEventListener('pointerup',end);
  stage.addEventListener('pointercancel',end);
})();
