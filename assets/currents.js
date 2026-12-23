/* All movement is decorative. Native scrolling, links and the full catalogue
   work independently of this layer. Positions come from untransformed parents. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const html = document.documentElement, hero = $('.hero'), horizon = $('.horizon');
  const grid = $('.exhibits'), cards = all('.exhibit'), studies = all('.study');
  const fold = $('.study-layout'), foot = $('footer');
  const relief = $('#ocean');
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
  let glass, hazePainted=false, lastStudyFrame=0;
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
  // The margins carry the same light down the entire page.
  // Use a single viewport-sized layer, irrespective of the length of the feed.
  const current = $('#undertow'), brush = current?.getContext('2d');
  const compact = matchMedia('(max-width:760px),(pointer:coarse) and (max-width:1024px)');
  let streamWidth=0,streamHeight=0,scrollPhase=0,waterline=0;
  let strands,bead;
  function sizeStream(){
    streamWidth=streamHeight=0;
    if(!brush || still())return;
    streamWidth=current.clientWidth;streamHeight=current.clientHeight;
    fit(current,brush,compact.matches?780:1520);
    const w=streamWidth,h=streamHeight;
    strands=brush.createLinearGradient(0,0,0,h);
    const tones=dark()?['#67e7fc','#ba9afa','#fca4c7','#ffd494','#faaccb','#9d9afa','#96e1fc']:
                        ['#2797b7','#7553d8','#d25ba1','#ef8b43','#dc5983','#8861d4','#168ca4'];
    tones.forEach((tone,i)=>strands.addColorStop(i/6,tone));
    // The same pearl is drawn at several depths. Bake its highlights once.
    bead=document.createElement('canvas');bead.height=bead.width=100;
    const b=bead.getContext('2d');
    const rim=b.createRadialGradient(57,58,1,50,50,47);
    ['#edcfff11','#f6fff854','#ffd2ada6','#e5bafb8c','#8c91cbae','#ffffffed'].forEach((tone,i)=>rim.addColorStop([0,.49,.68,.81,.94,1][i],tone));
    b.fillStyle=rim;b.beginPath();b.arc(50,50,47,0,tau);b.fill();
    b.strokeStyle='#fff';b.lineWidth=4;b.beginPath();b.arc(50,50,41,3.45,4.60);b.stroke();
    b.fillStyle='#fff';b.beginPath();b.ellipse(34,26,10,5,-.49,0,tau);b.fill();
    b.beginPath();b.arc(70,79,4,0,tau);b.fill();
  }
  function drawStream(){
    const w=streamWidth,h=streamHeight;
    brush.clearRect(0,0,w,h);
    if(waterline>=h)return;
    const t=clock;
    const amplitude=min(w,compact.matches?490:880),moon=dark();
    // Each strand twists through the others. The two folds travel in opposite
    // directions, so one is always visible even in narrow gallery gutters.
    for(let side=0;side<2;side++){
      const turn=side?-1:1;
      const angle=scrollPhase*.9+turn*t*.55+side*2.2;
      const xAt=(v,k)=>{
        const a=v*7.5+angle;
        const bend=.12*sin(a)+.068*sin(a*1.85-t*.47+side)+.105;
        const width=.048+.135*cos(a*.91+t*.35)+.038*sin(3*a+k*1.3);
        return side*w+turn*amplitude*(bend+k*width);
      };
      const haze=brush.createRadialGradient(0,0,0,0,0,1);
      haze.addColorStop(0,side?'#ffac72':'#9680fa');
      haze.addColorStop(.6,side?'#f98cc0a4':'#6bc4f998');
      haze.addColorStop(1,'#ddbaff00');
      brush.save();
      brush.translate(xAt(.5,0),h*(.5+.34*sin(angle*.87)));
      brush.scale(.64*amplitude,h*.59);
      brush.globalAlpha=dark()?.31:.38;brush.fillStyle=haze;brush.fillRect(-1,-1,2,2);
      brush.restore();
      for(let j=0;j<=21;j++){
        const k=j/10.5-1;
        brush.beginPath();
        for(let i=0;i<=64;i++){
          const v=i/64;
          const x=xAt(v,k);
          if(i)brush.lineTo(x,h*v);else brush.moveTo(x,0);
        }
        const bright=j%7===0;
        brush.lineWidth=bright?1.45:.8;
        brush.strokeStyle=bright&&j!==0?'#fffaf3':strands;
        brush.globalAlpha=bright?(moon?.54:.81):.19+.085*cos(k*7+t*1.17);
        brush.stroke();
      }
      for(let i=0;i<14;i++){
        const v=(i*.618+side*.15+t*(.021+.005*(i%4))+scrollPhase*.032)%1;
        const x=xAt(v,.9*sin(i*2.4)),y=h*v;
        brush.globalAlpha=.94*sin(PI*v)**.45;
        if(i%4===0){
          const radius=(i%3)*4+8+2.2*cos(i+t*.9);
          brush.drawImage(bead,x-radius,y-radius,2*radius,2*radius);
        }else{
          const r=1.3+3.9*(.5+.5*cos(2*t+i*3.8))**4;
          brush.fillStyle=i%3?'#fffdf7':strands;
          brush.beginPath();brush.moveTo(x,y-r*1.8);
          brush.quadraticCurveTo(x,y,x+r,y);brush.quadraticCurveTo(x,y,x,y+r*1.8);
          brush.quadraticCurveTo(x,y,x-r,y);brush.quadraticCurveTo(x,y,x,y-r*1.8);brush.fill();
        }
      }
    }
    brush.globalAlpha=1;
    if(waterline>0){
      brush.globalCompositeOperation='destination-in';
      const fall=brush.createLinearGradient(0,waterline,0,waterline+100);
      fall.addColorStop(0,'#fff0');fall.addColorStop(1,'#fff');
      brush.fillStyle=fall;brush.fillRect(0,0,w,h);
    }
    brush.globalCompositeOperation='source-over';
  }

  function size(){
    sizeStream();
    fit(wake,ctx,1720);fit(forms,pen,1100);
    glass?.resize();hazePainted=false;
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
  compact.addEventListener('change',size);
  [hero,horizon,forms,current].filter(Boolean).forEach(e=>resize.observe(e));
  const flow=new ResizeObserver(measure);
  [document.body,grid,fold].forEach(e=>flow.observe(e));

  // A bundle of caustics leaves the shell and spreads over the water. Its
  // origin tracks the aperture as the view closes in, including on phones.
  function drawWake(){
    const w=wake.clientWidth,h=wake.clientHeight,t=clock*.88, strength=smooth(travel);
    const live=relief.classList.contains('ready');
    const center=pivotX+mx*5-(live?.55*water:0);
    const y=pivotY+my*3+travel*h*.135+(live?.77*water:0);
    ctx.clearRect(0,0,w,h);
    const beyond=w<710?1.26:1.02;
    const ink=dark()?.77:.88;
    // Glass satellites emerge from the opening, then catch the light on
    // tilted elliptical paths. Fade behind the upper half of the shell.
    if(bead && !live){
      for(let k=0;k<3;k++){
        const a=t*(.86+.17*k)+k*2.09+travel*4.8;
        const radius=water*(1.16+.21*k)*(1+.49*strength);
        const width=radius*1.26,depth=radius*.59;
        const angle=-.46+.22*k+.18*sin(t*.5+k);
        ctx.save();
        ctx.translate(center-water*.20,y-water*.23);ctx.rotate(angle);
        const x=width*cos(a),z=sin(a);
        const rr=(.028+.013*k)*water*(.84+.25*z);
        ctx.globalAlpha=.66+.28*z;
        ctx.drawImage(bead,x-rr,depth*z-rr,rr*2,rr*2);
        for(let j=0;j<12;j++){
          const u=a-.105*j;
          ctx.beginPath();ctx.ellipse(0,0,width,depth,0,u-.107,u);
          ctx.globalAlpha=(1-j/12)*(.62+.25*sin(u));
          ctx.lineWidth=(1.65+.9*sin(u))*(1-.055*j);
          ctx.strokeStyle=j%3?'#fffbea':['#ffb899','#b494f8','#68dff5'][k];ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.strokeStyle=gradient;
    const height=live?.23*water:water;
    for(let i=0;i<29;i++){
      const k=i/28-.5, rate=k*2.3+t;
      const reach=(.57+strength*.48)*beyond;
      ctx.globalAlpha=((phone.matches?.22:.14)+strength*.28)*(1.1-abs(k));
      ctx.lineWidth=i%7===0?1.45:.64;
      ctx.beginPath();
      ctx.moveTo(center,y);
      ctx.bezierCurveTo(center-w*(.05+strength*.09),y+height*(.8+k*.75),
                        center+w*(.21+k*.18),y+height*(1.14+k*.3+sin(rate)*.12),
                        center-w*.036,y+height*(1.11+k*.25));
      ctx.bezierCurveTo(center-w*.27,y+height*(1.02+.19*sin(rate*1.6)+k*.29),
                        center-w*reach*.66,h*(.98+.15*sin(t+4*k+strength*4)),
                        center-w*reach,h*(.84+.3*sin(4*k+t*.7+strength*5)));
      ctx.stroke();
    }
    ctx.fillStyle='#fff8e7';
    for(let i=0;i<58;i++){
      const phase=i*2.39996, f=(i*.618+clock*(.028+.008*(i%4))+travel*.36)%1;
      const a=phase+t*.31+f*1.8, r=water*(.30+f*1.5+strength*.89);
      const x=center+r*cos(a)*1.56, yy=y+r*sin(a)*.82-(live?water:0);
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
    const t=clock*1.27, m=min(shape,meshes.length-1), a=Math.floor(m), b=min(a+1,meshes.length-1), f=smooth(m-a);
    const span=min(w*.335,h*.456);
    const yaw=.17*sin(t*.41)+mx*.24,pitch=.12*cos(t*.35)+my*.21;
    // Wait until the studies enter view before allocating a GL context.
    if(glass===undefined && !still()){
      try{glass=window.createStudyGlass?.(forms,studies) ?? null;}
      catch{glass=null;}
    }
    const rendered=glass?.draw(t,a,b,f,yaw,pitch,dark());
    if(rendered && hazePainted)return;
    pen.clearRect(0,0,w,h);
    hazePainted=rendered;
    const c=cos(yaw),s=sin(yaw),d=cos(pitch),r=sin(pitch);
    const n=phone.matches?32:48, steps=phone.matches?95:141;
    pen.lineJoin='round';pen.strokeStyle=palette;pen.fillStyle=palette;
    const haze=pen.createRadialGradient(.5*w,.5*h,0,.5*w,.5*h,span*1.16);
    haze.addColorStop(0,dark()?'#ebacde2a':'#ffc09745');haze.addColorStop(.58,dark()?'#7866ad25':'#dfc6ff3d');haze.addColorStop(1,'#aeaeff00');
    pen.fillStyle=haze;pen.fillRect(0,0,w,h);pen.fillStyle=palette;
    // Keep the lightweight illustration as the no-WebGL and context-loss path.
    if(rendered)return;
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
    if(streamWidth){
      scrollPhase=max(0,scrollY)*.0033;
      waterline=top.bottom-84;
    }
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
      // Always settle on a complete sculpture when scrolling stops.
      const nearest=Math.round(goal);
      goal=nearest;
      if(nearest!==active)studies.forEach((study,i)=>study.classList.toggle('active',i===nearest));
      active=nearest;
    }
    if(still())return;
    if(sceneOn){
      const zoom=1+travel*(innerWidth<=700?.38:.58);
      horizon.style.scale=zoom.toFixed(4);
      horizon.style.translate=(mx*5).toFixed(1)+'px '+(travel*top.height*.135+my*3).toFixed(1)+'px';
      $('.hello').style.translate='0 '+(-32*travel).toFixed(1)+'px';
      $('.hello').style.opacity=1-.8*smooth(clamp((travel-.32)/.58));
    }
    for(const [el,box] of rects){
      const at=cards.indexOf(el);
      if(at>=0){
        const link=el.firstElementChild, art=link.firstElementChild;
        if(list){
          link.style.transform=art.style.translate='';
          art.style.removeProperty('--gleam');
          continue;
        }
        const col=(at%cols)-(cols-1)*.5;
        const entry=1-smooth(clamp((height-box.top+16-abs(col)*12)/min(235,box.height*.74)));
        const pos=clamp((height-box.top)/(height+box.height));
        const bank=cols>1?col:at%2?1:-1;
        if(compact.matches){
          // Turn each print towards the reader, keeping its caption steady
          // while the image moves a little more slowly inside the frame.
          const edge=1-smooth(clamp((height-box.top)/min(height*.38,box.height*1.1)));
          const exit=smooth(clamp(-box.top/(box.height*.94)));
          const tilt=bank*(edge-exit);
          link.style.transform=(!edge&&!exit)?'':'perspective(850px) translateY('+((edge-exit)*34).toFixed(2)+'px) rotateX('+((edge-exit)*13).toFixed(2)+'deg) rotateZ('+(tilt*3.5).toFixed(2)+'deg) scale('+(1-.09*(edge+exit)).toFixed(4)+')';
          art.style.translate='0 '+((.5-pos)*14).toFixed(2)+'%';
          art.style.setProperty('--gleam',(-107+214*smooth(clamp((pos-.045)/.4))).toFixed(2)+'%');
          continue;
        }
        art.style.setProperty('--gleam',(-104+208*smooth(clamp((pos-.06-abs(col)*.075)/.4))).toFixed(2)+'%');
        link.style.transform=entry<.001?'':'perspective(1050px) translateY('+(entry*38)+'px) rotateX('+(entry*15)+'deg) rotateZ('+(bank*entry*3.2)+'deg) scale('+(1-entry*.079)+')';
        art.style.translate='0 '+((.5-pos)*8).toFixed(2)+'%';
      }else{
        const shift=parseFloat(el.style.translate.split(' ')[1])||0;
        const amount=1-smooth(clamp((height-box.top+shift+5)/min(compact.matches?225:170,height*.3)));
        if(el.matches('.rows a,.jobs details,.companies li')){
          const proximity=1-smooth(clamp(abs(box.top-shift+box.height*.5-height*.45)/(height*.4)));
          el.style.setProperty('--focus',proximity.toFixed(3));
        }
        const item=el.matches('.about figure')?el.firstElementChild.firstElementChild:el;
        if(el.matches('.about figure')){
          item.style.scale=(1-(compact.matches?.14:.12)*amount).toFixed(3);
          item.style.rotate=(-2.5*amount).toFixed(2)+'deg';
        }else{
          item.style.translate=amount>.001?'0 '+(amount*(compact.matches?35:29)).toFixed(2)+'px':'';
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
    const flowing=streamWidth && waterline<streamHeight;
    if(formOn && (glass || now-drawn>31)){
      // Keep the selected study in sync, including on a slow software renderer.
      shape+=(goal-shape)*(1-exp(-(now-lastStudyFrame)*.008));
      if(abs(shape-goal)<.001)shape=goal;
      lastStudyFrame=now;
      drawForm();
    }
    if(now-drawn>31){
      drawn=now;
      if(sceneOn)drawWake();
      if(flowing)drawStream();
      else if(streamWidth)brush.clearRect(0,0,streamWidth,streamHeight);
    }
    if(sceneOn||formOn||flowing)schedule();
  }
  function reset(){
    if(still()){
      horizon.style.scale=horizon.style.translate='';
      $('.hello').style.translate=$('.hello').style.opacity=sun.style.transform='';
      for(const el of apertures){el.style.opacity=el.style.translate='';el.style.removeProperty('--focus')}
      const portrait=$('.about figure img');portrait.style.scale=portrait.style.rotate='';
      for(const el of cards){el.firstElementChild.style.transform='';el.querySelector('.art').style.translate='';el.querySelector('.art').style.removeProperty('--gleam')}
      tx=ty=mx=my=0;
      shape=goal;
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
