/* All movement is decorative. Native scrolling, links and the full catalogue
   work independently of this layer. Positions come from untransformed parents. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const html = document.documentElement, hero = $('.hero'), horizon = $('.horizon');
  const grid = $('.exhibits'), cards = all('.exhibit'), studies = all('.study');
  const fold = $('.study-layout'), foot = $('footer');
  const wake = $('#wake'), forms = $('#forms'), sun = $('.sun-disc');
  const ctx = wake.getContext('2d'), pen = forms.getContext('2d');
  if (!ctx || !pen || !window.ResizeObserver || !window.IntersectionObserver) return;

  const {sin,cos,PI,min,max,exp,abs} = Math, tau = PI*2;
  const clamp = v => max(0,min(1,v)), smooth = x => x*x*(3-2*x);
  const phone = matchMedia('(max-width:760px)'), hover = matchMedia('(hover:hover) and (pointer:fine)');
  const still = () => html.classList.contains('still');
  const dark = () => html.dataset.theme === 'dark';
  const apertures = all('.rows a,.about figure,.companies li,.jobs details,.footer-links>div,#un-talk,.section-title,.work-intro,.about h2,.about p');
  const visible = new Set();
  let sceneOn=false, formOn=false, footOn=false, pending=0, dirty=true;
  let last=0, clock=0, drawn=-1, travel=0, goal=0, shape=0, active=-1, chosen=null;
  let tx=0, ty=0, mx=0, my=0;
  let pivotX=0, pivotY=0, water=0, gradient, palette;
  function schedule(){
    if (!pending && !document.hidden && !document.querySelector('dialog[open]')) pending=requestAnimationFrame(tick);
  }
  function measure(){dirty=true;schedule()}
  const view = new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.target===hero) sceneOn=e.isIntersecting;
      else if(e.target===fold) formOn=e.isIntersecting;
      else if(e.target===foot) footOn=e.isIntersecting;
      else if(e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    measure();
  }, {rootMargin:'90px 0px'});
  [hero,fold,foot,...cards,...apertures].forEach(node=>view.observe(node));

  function fit(canvas,context,limit){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    const scale=min(devicePixelRatio||1,2,limit/max(w,1));
    canvas.width=max(1,Math.round(w*scale));canvas.height=max(1,Math.round(h*scale));
    context.setTransform(scale,0,0,scale,0,0);
  }
  function size(){
    fit(wake,ctx,1720);fit(forms,pen,1100);
    // The opening is at 74% across the photograph in either theme.
    pivotX=horizon.offsetLeft+horizon.clientWidth*(.74+(innerWidth<=700?.34:0));
    pivotY=horizon.offsetTop+horizon.clientHeight*.53;
    water=horizon.clientHeight*.31;
    gradient=ctx.createLinearGradient(0,0,hero.clientWidth,0);
    palette=pen.createLinearGradient(0,0,forms.clientWidth,forms.clientHeight*.7);
    ['#71cfe8','#9b84ed','#ffadbf','#fff5cb','#fffefa','#ffd3ac','#afb9ff'].forEach((c,i)=>gradient.addColorStop(i/6,c));
    (dark()?['#96f3ef','#9eaaff','#e6b8ff','#ffb3cc','#ffde93']:['#248e9d','#5b66bd','#9d55ac','#d45375','#e19339'])
      .forEach((c,i)=>palette.addColorStop(i/4,c));
    if(still())drawForm();
    measure();
  }
  const resize=new ResizeObserver(size);
  [hero,horizon,forms].forEach(e=>resize.observe(e));
  const flow=new ResizeObserver(measure);
  [document.body,grid,fold].forEach(e=>flow.observe(e));

  // A bundle of caustics leaves the shell and spreads over the water. Its
  // origin tracks the aperture as the view closes in, including on phones.
  function drawWake(){
    const w=wake.clientWidth,h=wake.clientHeight,t=clock*.65, strength=smooth(travel);
    const center=pivotX+mx*5, y=pivotY+my*3+travel*h*.135;
    ctx.clearRect(0,0,w,h);
    const beyond=w<710?1.26:1.02;
    const ink=dark()?.52:.61;
    ctx.strokeStyle=gradient;
    for(let i=0;i<29;i++){
      const k=i/28-.5, rate=k*2.3+t;
      const reach=(.57+strength*.48)*beyond;
      ctx.globalAlpha=(.085+strength*.28)*(1.1-abs(k));
      ctx.lineWidth=i%7===0?1.45:.64;
      ctx.beginPath();
      ctx.moveTo(center,y);
      ctx.bezierCurveTo(center-w*(.05+strength*.09),y+water*(.8+k*.75),
                        center+w*(.21+k*.18),y+water*(1.14+k*.3+sin(rate)*.12),
                        center-w*.036,y+water*(1.11+k*.25));
      ctx.bezierCurveTo(center-w*.27,y+water*(1.02+.19*sin(rate*1.6)+k*.29),
                        center-w*reach*.66,h*(.98+.15*sin(t+4*k+strength*4)),
                        center-w*reach,h*(.84+.3*sin(4*k+t*.7+strength*5)));
      ctx.stroke();
    }
    ctx.fillStyle='#fff8e7';
    for(let i=0;i<58;i++){
      const phase=i*2.39996, f=(i*.618+clock*(.028+.008*(i%4))+travel*.36)%1;
      const a=phase+t*.31+f*1.8, r=water*(.30+f*1.5+strength*.89);
      const x=center+r*cos(a)*1.56, yy=y+r*sin(a)*.82;
      const glimmer=(.5+.5*cos(i*7.1+clock*1.56))**5;
      const rad=.6+1.1*(i%3)/2+glimmer*(2.6+strength*3.6);
      ctx.globalAlpha=ink*sin(PI*f)*(.48+glimmer*.7);
      ctx.beginPath();ctx.moveTo(x,yy-rad*1.8);
      ctx.quadraticCurveTo(x,yy,x+rad,yy);ctx.quadraticCurveTo(x,yy,x,yy+rad*1.8);
      ctx.quadraticCurveTo(x,yy,x-rad,yy);ctx.quadraticCurveTo(x,yy,x,yy-rad*1.8);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  // Project a mesh of travelling silk threads. Each study supplies a surface
  // sampled with the same coordinates, so every thread can change continuously.
  const surfaces={
    'salish-sea'(out,u,v,t){
      const a=u*4.1-v*2.3-t*.64;
      const h=.28*sin(a)+.11*cos(u*6.8+v*3.2+t*.61)+.055*sin(a*2.3);
      out[0]=u*1.32+.11*v;out[1]=v*.45+h;out[2]=v*.48-h*.31;
    },
    sphere(out,u,v,t){
      const lat=v*1.556, long=PI*u+t*.24+v*.4;
      const r=.85*cos(lat), x=r*cos(long), y=.85*sin(lat), z=r*sin(long);
      out[0]=x*.88-y*.463;out[1]=y*.88+x*.463;out[2]=z;
    },
    monitor(out,u,v,t){
      const p=5*u+v*1.94-t*.78;
      const wave=(.78-.59*u*u)*(.76*sin(p)+.33*sin(2*p-v*4)+.11*sin(4*p+v*2));
      out[0]=1.29*u;out[1]=wave+v*.19;out[2]=v*.61+.24*cos(p);
    },
    reword(out,u,v,t){
      const a=PI*(1.17*u+.105*v+.067*sin(t*.67));
      const radius=.63+v*.20;
      out[0]=1.15*sin(a)+.11*v;out[1]=radius*.8*sin(2*a+.32)+.1*cos(a+t*.72);out[2]=radius*cos(a);
    },
    noog(out,u,v,t){
      const a=u*PI, r=.64+.157*cos(a*7+t*.44+v*1.64)+v*.122;
      out[0]=r*cos(a);out[1]=r*sin(a);out[2]=.32*sin(7*a+v*2+t*.44)+.23*v;
    }
  };
  const meshes=studies.map(s=>surfaces[s.dataset.study] || surfaces['salish-sea']);
  const start=[], end=[];
  function drawForm(){
    const w=forms.clientWidth,h=forms.clientHeight;
    pen.clearRect(0,0,w,h);
    const t=still()?0:clock, m=min(shape,meshes.length-1), a=Math.floor(m), b=min(a+1,meshes.length-1), f=smooth(m-a);
    const span=min(w*.304,h*.437);
    const yaw=.17*sin(t*.41)+mx*.24,pitch=.12*cos(t*.35)+my*.21;
    const c=cos(yaw),s=sin(yaw),d=cos(pitch),r=sin(pitch);
    const n=phone.matches?32:48, steps=phone.matches?95:141;
    pen.lineJoin='round';pen.strokeStyle=palette;pen.fillStyle=palette;
    const haze=pen.createRadialGradient(.5*w,.5*h,0,.5*w,.5*h,span*1.16);
    haze.addColorStop(0,dark()?'#ebacde2a':'#ffc09745');haze.addColorStop(.58,dark()?'#7866ad25':'#dfc6ff3d');haze.addColorStop(1,'#aeaeff00');
    pen.fillStyle=haze;pen.fillRect(0,0,w,h);pen.fillStyle=palette;
    for(let j=0;j<=n;j++){
      const v=j/n*2-1;
      const light=Math.round(((j*.618+t*.065)%1)*steps);
      let gx,gy,gz;
      pen.beginPath();
      for(let i=0;i<=steps;i++){
        const u=2*i/steps-1;
        meshes[a](start,u,v,t);if(f>0) meshes[b](end,u,v,t);
        const x=f?start[0]*(1-f)+end[0]*f:start[0], y=f?start[1]*(1-f)+end[1]*f:start[1], z=f?start[2]*(1-f)+end[2]*f:start[2];
        const depth=z*c-x*s, scale=span/(1-(depth*d+y*r)*.19);
        const xx=w*.5+(x*c+z*s)*scale, yy=h*.5+(y*d-depth*r)*scale;
        if(!i)pen.moveTo(xx,yy);else pen.lineTo(xx,yy);
        if(i===light){gx=xx;gy=yy;gz=depth}
      }
      pen.lineWidth=(j%6===0?1.28:.78)*(phone.matches?.85:1);
      pen.globalAlpha=(.49+.19*cos(v*3.1+t*.73))*(dark()?1:.93);
      pen.stroke();
      pen.globalAlpha=.87;pen.beginPath();pen.arc(gx,gy,max(.65,1.78+gz),0,tau);pen.fill();
    }
    pen.globalAlpha=1;
  }

  function read(){
    dirty=false;
    const height=innerHeight;
    const top=hero.getBoundingClientRect();
    travel=clamp(-top.top/top.height);
    const desktop=innerWidth>900, cols=desktop?3:innerWidth>700?2:1;
    const list=grid.dataset.mode==='list';
    const rects=Array.from(visible,el=>[el,el.getBoundingClientRect()]);
    const bottom=foot.getBoundingClientRect();
    const end=clamp((height-bottom.top)/min(height,bottom.height));
    if(formOn && !still()){
      const y=height*(phone.matches?.57:.47);
      const centers=studies.map(item=>{const box=item.getBoundingClientRect();return box.top+box.height*.5});
      goal=0;
      for(let i=1;i<centers.length;i++){
        const fraction=(y-centers[i-1])/(centers[i]-centers[i-1]);
        goal+=smooth(clamp((fraction-.22)/.56));
      }
      if(chosen!==null && abs(centers[chosen]-y)<height*.55)goal=chosen;
      const nearest=Math.round(goal);
      if(nearest!==active)studies.forEach((study,i)=>study.classList.toggle('active',i===nearest));
      active=nearest;
    }
    if(still())return;
    if(sceneOn){
      const zoom=1+travel*(innerWidth<=700?.26:.48);
      horizon.style.scale=zoom.toFixed(4);
      horizon.style.translate=(mx*5).toFixed(1)+'px '+(travel*top.height*.135+my*3).toFixed(1)+'px';
      $('.hello').style.translate='0 '+(-32*travel).toFixed(1)+'px';
      $('.hello').style.opacity=1-.8*smooth(clamp((travel-.32)/.58));
    }
    for(const [el,box] of rects){
      const at=cards.indexOf(el);
      if(at>=0){
        const link=el.firstElementChild, art=link.firstElementChild;
        if(list){link.style.transform='';art.style.translate='';continue}
        const col=(at%cols)-(cols-1)*.5;
        const entry=1-smooth(clamp((height-box.top+16-abs(col)*12)/min(235,box.height*.74)));
        const pos=clamp((height-box.top)/(height+box.height));
        const bank=cols>1?col:at%2?1:-1;
        link.style.transform=entry<.001?'':'perspective(1050px) translateY('+(entry*26)+'px) rotateX('+(entry*10)+'deg) rotateZ('+(bank*entry*2.6)+'deg) scale('+(1-entry*.055)+')';
        art.style.translate='0 '+((.5-pos)*8).toFixed(2)+'%';
      }else{
        const shift=parseFloat(el.style.translate.split(' ')[1])||0;
        const amount=1-smooth(clamp((height-box.top+shift+5)/min(170,height*.28)));
        const item=el.matches('.about figure')?el.firstElementChild.firstElementChild:el;
        if(el.matches('.about figure')){
          item.style.scale=(1-.075*amount).toFixed(3);
          item.style.rotate=(-2.5*amount).toFixed(2)+'deg';
        }else{
          item.style.translate=amount>.001?'0 '+(amount*15).toFixed(2)+'px':'';
          item.style.opacity=amount>.001?1-.62*amount:'';
        }
      }
    }
    if(footOn) sun.style.transform='translateY('+((1-smooth(end))*77).toFixed(2)+'%)';
  }
  function tick(now){
    pending=0;
    if(document.hidden||document.querySelector('dialog[open]'))return;
    const dt=min(.05,(now-last)*.001);last=now;
    if(!still())clock+=dt;
    if(abs(tx-mx)+abs(ty-my)>.001){
      const ease=1-exp(-dt*5);
      mx+=(tx-mx)*ease;my+=(ty-my)*ease;dirty=true;
    }
    if(dirty)read();
    if(still())return;
    shape+=(goal-shape)*(1-exp(-dt*8));
    if(abs(shape-goal)<.001)shape=goal;
    if(now-drawn>31){
      drawn=now;
      if(sceneOn)drawWake();
      if(formOn)drawForm();
    }
    if(sceneOn||formOn)schedule();
  }
  function reset(){
    if(still()){
      horizon.style.scale=horizon.style.translate='';
      $('.hello').style.translate=$('.hello').style.opacity=sun.style.transform='';
      for(const el of apertures){el.style.opacity=el.style.translate=''}
      const portrait=$('.about figure img');portrait.style.scale=portrait.style.rotate='';
      for(const el of cards){el.firstElementChild.style.transform='';el.querySelector('.art').style.translate=''}
      tx=ty=mx=my=shape=goal=0;
      active=-1;
      studies.forEach(s=>s.classList.remove('active'));
    }
    size();
  }
  window.addEventListener('scenechange',reset);
  window.addEventListener('scroll',measure,{passive:true});
  window.addEventListener('resize',measure,{passive:true});
  document.addEventListener('visibilitychange',measure);
  window.addEventListener('pageshow',measure);
  for(const area of [hero,fold]){
    area.addEventListener('pointermove',event=>{
      if(still()||!hover.matches||event.pointerType!=='mouse')return;
      tx=event.clientX/innerWidth*2-1;ty=event.clientY/innerHeight*2-1;
      schedule();
    },{passive:true});
    area.addEventListener('pointerleave',()=>{tx=ty=0;schedule()});
  }
  studies.forEach((el,i)=>{
    el.addEventListener('pointermove',e=>{if(hover.matches&&e.pointerType==='mouse'&&chosen!==i){chosen=i;measure()}});
    el.addEventListener('pointerleave',()=>{chosen=null;measure()});
    el.addEventListener('focusin',()=>{chosen=i;measure()});
    el.addEventListener('focusout',()=>{chosen=null;measure()});
  });
  reset();
})();
