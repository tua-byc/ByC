(function(){
  var stage=document.getElementById('stage'),cam=document.getElementById('cam'),scene=document.getElementById('scene'),
      snow=document.getElementById('snow'),btn=document.getElementById('toggle'),
      zin=document.getElementById('zin'),zout=document.getElementById('zout');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)');
  var open=false,t=0,last=0,raf=0,yawOff=0,pitchOff=0,drag=null;
  var zoom=1,px=0,py=0,ZMAX=3,pts={},pinch=null,g0=1;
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
    applyZoom();
  }
  if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);else addEventListener('resize',fit);
  fit();

  function draw(now){
    var e=ease(t),phi=3+87*e;
    var pitch=clamp(54-35*e+pitchOff,12,72);
    // siempre de frente (yaw 0), cerrada y abierta; solo gira si se arrastra
    var yaw=yawOff;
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
      if(t===1){document.body.classList.add('is-open');if(!drag){yawOff=0;pitchOff=0}}
    }
    draw(now);
    if(t!==goal||drag)schedule();else last=0;
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(frame)}
  function toggle(){
    open=!open;
    btn.textContent=open?'Cerrar la tarjeta':'Abrir la tarjeta';
    if(!open)document.body.classList.remove('is-open');
    schedule();
  }
  btn.addEventListener('click',toggle);

  // ---- zoom ----
  // la cámara se traslada (px,py) y se escala (zoom); el desplazamiento se limita para no perder la tarjeta
  function applyZoom(){
    var b=stage.getBoundingClientRect(),mx=b.width*(zoom-1)/2,my=b.height*(zoom-1)/2;
    px=clamp(px,-mx,mx);py=clamp(py,-my,my);
    cam.style.setProperty('--z',zoom.toFixed(3));
    cam.style.setProperty('--px',px.toFixed(1)+'px');
    cam.style.setProperty('--py',py.toFixed(1)+'px');
    zin.disabled=zoom>=ZMAX-.001;zout.disabled=zoom<=1.001;
  }
  // acerca o aleja dejando fijo el punto de pantalla (cx,cy)
  function zoomAt(nz,cx,cy){
    nz=clamp(nz,1,ZMAX);if(nz<1.02)nz=1;
    var b=stage.getBoundingClientRect(),ox=cx-(b.left+b.width/2),oy=cy-(b.top+b.height/2);
    px=ox-(ox-px)*nz/zoom;py=oy-(oy-py)*nz/zoom;zoom=nz;
    applyZoom();
  }
  function zoomCenter(f){
    var b=stage.getBoundingClientRect();
    cam.classList.add('smooth');setTimeout(function(){cam.classList.remove('smooth')},260);
    zoomAt(zoom*f,b.left+b.width/2,b.top+b.height/2);
  }
  zin.addEventListener('click',function(){zoomCenter(1.5)});
  zout.addEventListener('click',function(){zoomCenter(1/1.5)});
  stage.addEventListener('wheel',function(ev){
    ev.preventDefault();
    var dy=ev.deltaY*(ev.deltaMode===1?33:1);
    zoomAt(zoom*Math.exp(-dy*(ev.ctrlKey?.01:.0015)),ev.clientX,ev.clientY); // ctrlKey = pellizco en trackpad
  },{passive:false});
  // Safari en Mac manda el pellizco del trackpad como gesture*; en iPhone lo manejan los pointer events
  stage.addEventListener('gesturestart',function(ev){ev.preventDefault();g0=zoom});
  stage.addEventListener('gesturechange',function(ev){
    ev.preventDefault();
    if(Object.keys(pts).length>=2)return;
    var b=stage.getBoundingClientRect();
    zoomAt(g0*ev.scale,ev.clientX||b.left+b.width/2,ev.clientY||b.top+b.height/2);
  });

  // ---- un dedo o mouse: tocar abre/cierra, arrastrar gira; dos dedos: pellizco para zoom ----
  function pinchState(){
    var k=Object.keys(pts),a=pts[k[0]],b=pts[k[1]];
    return {d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};
  }
  stage.addEventListener('pointerdown',function(ev){
    if(ev.button||ev.target.closest('.zoom'))return;
    pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};
    try{stage.setPointerCapture(ev.pointerId)}catch(_){}
    var n=Object.keys(pts).length;
    if(n===1)drag={x:ev.clientX,y:ev.clientY,moved:false};
    else if(n===2){drag=null;pinch=pinchState()}
  });
  stage.addEventListener('pointermove',function(ev){
    if(!pts[ev.pointerId])return;
    pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};
    if(pinch){
      if(Object.keys(pts).length<2)return;
      var n=pinchState();
      px+=n.mx-pinch.mx;py+=n.my-pinch.my;
      zoomAt(zoom*n.d/pinch.d,n.mx,n.my);
      pinch=n;return;
    }
    if(!drag)return;
    var dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
    if(!drag.moved&&Math.sqrt(dx*dx+dy*dy)<6)return;
    drag.moved=true;drag.x=ev.clientX;drag.y=ev.clientY;
    yawOff=clamp(yawOff+dx*.3,-45,45);
    pitchOff=clamp(pitchOff+dy*.25,-40,40);
    schedule();
  });
  function end(ev){
    if(!pts[ev.pointerId])return;
    delete pts[ev.pointerId];
    if(pinch){if(Object.keys(pts).length<2)pinch=null;drag=null;return} // tras un pellizco no se abre ni gira
    if(!drag)return;
    var moved=drag.moved;drag=null;
    if(!moved&&ev.type==='pointerup')toggle();
    schedule();
  }
  stage.addEventListener('pointerup',end);
  stage.addEventListener('pointercancel',end);
})();
