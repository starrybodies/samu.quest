/* The four letters are ordinary links until their shared dialog is ready. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const box=$('#facets'),viewer=$('#viewer'),sky=$('.facet-sky'),canvas=sky.querySelector('canvas');
  if(!box?.showModal)return;
  const ctx=canvas.getContext('2d'),panes=all('[data-pane]'),choices=all('[data-to]');
  const still=()=>document.documentElement.classList.contains('still');
  const motionAllowed=()=>box.open&&!viewer.open&&!document.hidden&&!!ctx;
  const {PI,sin,cos,min,max,sqrt,abs,exp}=Math, circle=2*PI;
  const easing='cubic-bezier(.17,.72,.22,1)';
  let key='S',t=0,raf=0,last=0,sx=0,sy=0,tx=0,ty=0,shock=0,h=0,w=0,r=0,center=0;
  let origin=null,gesture=null;
  function rise(el,frames,duration,delay=0){
    if(still()||!el.animate)return;
    el.getAnimations().forEach(effect=>effect.cancel());
    el.animate(frames,{duration,delay,easing,fill:'backwards'});
  }
  function choose(letter,source){
    const first=!box.open;
    const direction='SAMU'.indexOf(letter)<'SAMU'.indexOf(key)?-1:1;
    key=letter;box.dataset.at=key;box.setAttribute('aria-labelledby','facet-'+key);
    const shown=panes.find(p=>p.dataset.pane===key);
    for(const p of panes)p.hidden=p!==shown;
    const active=choices.find(b=>b.dataset.to===key);
    for(const b of choices)b.setAttribute('aria-pressed',String(active===b));
    if(first){
      origin=source;
      box.showModal();
      const a=source.getBoundingClientRect(),b=box.getBoundingClientRect();
      const x=(a.left+a.width*.5-b.left-b.width*.5)*.68;
      const y=(a.top+a.height*.5-b.top-b.height*.5)*.68;
      rise(box,[{opacity:.2,transform:'translate('+x+'px,'+y+'px) scale(.35) rotate('+(-x*.021)+'deg)'},{opacity:1,transform:'none'}],540);
    }
    box.scrollTop=0;
    active.focus({preventScroll:true});
    const travel=direction*(first?0:30);
    for(const [i,el] of [...shown.querySelectorAll('h2,p,a')].entries()){
      rise(el,[{opacity:0,transform:'translate('+travel+'px,12px)'},{opacity:1,transform:'none'}],410,40+i*45);
    }
    rise(sky,[{opacity:.4,transform:'scale(1.09)'},{opacity:1,transform:'none'}],490);
    shock=still()?0:1;tx=ty=sx=sy=0;
    size();run();
    window.dispatchEvent(new Event('scenechange'));
  }
  for(const el of all('.facet-key')){
    el.setAttribute('aria-haspopup','dialog');el.setAttribute('aria-controls','facets');
    el.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();choose(el.dataset.letter,el);
    });
    el.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();el.click()}});
  }
  choices.forEach(b=>b.onclick=()=>choose(b.dataset.to));
  function step(n){choose('SAMU'[('SAMU'.indexOf(key)+n+4)%4])}
  box.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
    else if(/^[samu]$/i.test(e.key))choose(e.key.toUpperCase());
  });
  $('.facet-close').onclick=()=>box.close();
  box.addEventListener('click',e=>{
    if(e.target!==box)return;
    const b=box.getBoundingClientRect();
    if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)box.close();
  });
  let jump=null;
  box.addEventListener('close',()=>{
    run();window.dispatchEvent(new Event('scenechange'));
    if(jump){
      const section=jump;jump=null;
      section.open=true;
      if(location.hash!=='#'+section.id)history.pushState(null,'','#'+section.id);
      section.querySelector('summary').focus({preventScroll:true});
      section.scrollIntoView({block:'center'});
    }else origin?.focus({preventScroll:true});
  });
  for(const a of all('#facets a[href^="#"]'))a.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();jump=$(a.hash);box.close();
  });
  sky.onpointerdown=e=>{
    gesture=[e.clientX,e.clientY];sky.setPointerCapture(e.pointerId);
    if(!still())shock=1;
  };
  sky.onpointermove=e=>{
    const b=sky.getBoundingClientRect();
    tx=2*(e.clientX-b.left)/b.width-1;ty=2*(e.clientY-b.top)/b.height-1;
  };
  sky.onpointerup=e=>{
    if(!gesture)return;
    const dx=e.clientX-gesture[0],dy=e.clientY-gesture[1];gesture=null;
    if(abs(dx)>50&&abs(dx)>abs(dy)*1.45)step(dx<0?1:-1);
  };
  sky.onpointercancel=sky.onpointerleave=()=>{gesture=null;tx=ty=0};

  function size(){
    if(!box.open||!ctx)return;
    const scale=min(2,devicePixelRatio||1);
    w=sky.clientWidth;h=sky.clientHeight;
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const rem=parseFloat(getComputedStyle(document.documentElement).fontSize);
    center=h*.5+1.25*rem;r=min(w*.28,(h-rem*3.75)*.5);
    ctx.setTransform(scale,0,0,scale,w*.5*scale,center*scale);
    render();
  }
  const sprites=new Map();
  function glow(x,y,rad,color,alpha){
    let mist=sprites.get(color);
    if(!mist){
      mist=document.createElement('canvas');mist.width=mist.height=96;
      const b=mist.getContext('2d'),g=b.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,color);g.addColorStop(.28,color+'87');g.addColorStop(1,color+'00');
      b.fillStyle=g;b.fillRect(0,0,96,96);sprites.set(color,mist);
    }
    ctx.globalAlpha=alpha;ctx.drawImage(mist,x-rad,y-rad,rad*2,rad*2);
  }
  function dot(x,y,radius,c,opacity=1){
    ctx.globalAlpha=opacity;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,radius,0,circle);ctx.fill();
  }
  function stroke(c,a,l=.8){ctx.globalAlpha=a;ctx.lineWidth=l;ctx.strokeStyle=c;ctx.stroke()}
  function line(a,b,c,alpha,width){
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);stroke(c,alpha,width);
  }
  function edge(a,b,f,c){
    line(a,b,c,.35);
    const x=a[0]*(1-f)+b[0]*f,y=a[1]*(1-f)+b[1]*f;
    glow(x,y,7,c,.53);dot(x,y,1.25,'#fff');
  }
  function turn(p,a,b,angle){
    const u=p[a]*cos(angle)-p[b]*sin(angle);
    p[b]=p[b]*cos(angle)+p[a]*sin(angle);p[a]=u;
  }
  function project(p,scale){
    const f=scale/(1-.16*p[2]);return [p[0]*f,p[1]*f];
  }
  // A corona of radial harmonics. The original record sleeve stays upright.
  function record(){
    const beat=.5+.5*sin(t*4.85);
    glow(0,0,r*1.52,'#ff512b',.42);
    for(let i=0;i<160;i++){
      const a=i/160*circle+t*.11;
      const hit=(.5+.5*sin(7*a-3*t+2*cos(3*a+1.9*t)))**3;
      const length=(.74+.19*hit+.056*sin(17*a+t*2)+beat*.052)*r;
      line([cos(a)*.69*r,sin(a)*.69*r],[cos(a)*length,sin(a)*length],i%3?'#ff9d57':'#fff5ad',.62+hit*.35,1.25);
    }
    for(let j=0;j<17;j++){
      ctx.beginPath();
      for(let i=0;i<=112;i++){
        const x=(i/112-.5)*w;
        const a=x/r;
        const yy=r*(.15+.32*sin(a*4+t*1.65+j*.1)+.19*sin(a*7-t*2.4+j*.06)+.027*j-.22);
        ctx.lineTo(x,yy+sy*10);
      }
      stroke(j%4?'#ff8d7f':'#ffe48f',.19+.07*cos(t+j),j%4?.72:1.2);
    }
    for(let j=0;j<3;j++){
      const a=t*(.36+j*.18)+2.09*j+sx*.5;
      ctx.beginPath();ctx.ellipse(0,0,r*(1.18+j*.4),r*.56,(j-1)*.39,0,circle);stroke('#ffd593',.29);
      const pos=[cos(a)*r*(1.18+j*.4),sin(a)*r*.56];turn(pos,0,1,(j-1)*.39);
      glow(...pos,15,'#ff9c3c',.9);dot(...pos,2,'#fff1c2');
    }
  }
  // A rotating octahedron forwards light through a branching circuit.
  function machine(){
    for(const sign of [-1,1]){
      for(let j=-4;j<=4;j++){
        const progress=(t*.4+j*.18+2)%1;
        const off=r*j*.18;
        const pts=[[0,0],[sign*r*.59,off*.45],[sign*r*(.81+.06*abs(j)),off*.45],[sign*r*1.56,off],[sign*w*.52,off]];
        for(let i=1;i<pts.length;i++)line(pts[i-1],pts[i],'#83faff',.24);
        const x=sign*r*(.81+.06*abs(j));
        dot(x,off*.45,1.5,'#72e1fa',.86);
        const n=progress*4|0;edge(pts[n],pts[n+1],progress*4-n,'#8ff9f8');
      }
    }
    glow(0,0,r*1.31,'#1dd4da',.46);
    const vertices=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1.16,0],[0,-1.16,0]];
    for(const p of vertices){turn(p,0,2,t*.79+sx);turn(p,1,2,.4*sin(t*.72)+sy*.2);turn(p,0,1,-.23+.18*cos(t*.5))}
    const screens=vertices.map(p=>project(p,r*.77));
    for(const cap of [4,5])for(let i=0;i<4;i++){
      const j=(i+1)%4,a=screens[i],b=screens[j],c=screens[cap];
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();
      const g=ctx.createLinearGradient(...a,...c);
      g.addColorStop(0,'#8dfaff');g.addColorStop(1,i%2?'#576af8':'#152755');
      ctx.fillStyle=g;ctx.globalAlpha=.22+.16*sin(t+i*2+cap);ctx.fill();
      stroke('#b3fcff',.88,1.05);
      for(let k=1;k<7;k++){
        const f=(k/7+t*.21)%1;
        line([a[0]*(1-f)+c[0]*f,a[1]*(1-f)+c[1]*f],[b[0]*(1-f)+c[0]*f,b[1]*(1-f)+c[1]*f],'#abfdff',.25,.5);
      }
    }
    screens.forEach(p=>{glow(...p,12,'#67fffc',.85);dot(...p,2.15,'white')});
    glow(0,0,24,'#89fffc',.84);
  }
  // A signal moves out across a field of people, spreading to successive rings.
  function network(){
    const wave=(t*.37)%1;
    ctx.save();ctx.rotate(-.16+.12*sx);
    for(let i=0;i<7;i++){
      const radius=(.27+(i+wave)*.31)*r;
      ctx.beginPath();ctx.ellipse(0,0,radius,radius*.57,0,0,circle);
      stroke(i%2?'#ff809a':'#ffb673',.75*(1-i/7),.9);
    }
    let prev=[[0,0]];
    for(let i=1;i<=6;i++){
      const band=[],n=6*i;
      for(let j=0;j<n;j++){
        const a=circle*j/n + .19*sin(t*.89+i)+t*.12;
        const d=(i*.325+.05*sin(a*6+1.4*t))*r;
        const p=[d*cos(a),d*sin(a)*.53+r*.087*sin(i-t*2)];
        const glowAmt=(.5+.5*cos(i*1.05-wave*circle))**5;
        line(p,prev[Math.round(j/n*prev.length)%prev.length],'#ffa7c1',.17+glowAmt*.29,.7);
        const color=j%2?'#ff86a6':'#ffc983';
        glow(...p,5+glowAmt*10,color,.47+.36*glowAmt);
        dot(...p,1.28+glowAmt*1.64,color);dot(...p,.84,'#fff');
        band.push(p);
      }
      prev=band;
    }
    ctx.restore();
    glow(0,0,r*.55,'#ff6b66',.95);glow(0,0,24,'#ffd795',.98);
    dot(0,0,r*.098,'#fff4d9');
  }
  // Rotate the 16 vertices in two independent 4D planes, then project twice.
  function dimension(){
    glow(0,0,r*1.4,'#8552fb',.6);
    const colors=['#9cdeff','#ffe2a0','#ff9cdb','#cbb5ff'];
    const pts=Array.from({length:16},(_,i)=>{
      const p=[0,1,2,3].map(j=>i&(1<<j)?1:-1);
      turn(p,0,3,t*.46+sx*.52);turn(p,1,2,t*.41+.64+sy*.47);turn(p,0,2,t*.28);turn(p,0,1,-.32);
      return project(p,r*.37/(1-.22*p[3]));
    });
    for(let k=0;k<3;k++){
      const a=t*.25+k*1.05;
      const tilt=.25*sin(a)+.24*(k-1);
      ctx.beginPath();ctx.ellipse(0,0,r*(1.32+k*.32),r*(.41+k*.045),tilt,0,circle);stroke(colors[k],.36);
      const p=[r*(1.32+k*.32)*cos(3*a),r*(.41+k*.045)*sin(3*a)];
      turn(p,0,1,tilt);glow(...p,13,colors[k],.85);dot(...p,2,'#fff');
    }
    pts.forEach((a,i)=>{
      for(let j=0;j<4;j++){
        if(i&(1<<j))continue;
        const b=pts[i|(1<<j)];
        line(a,b,colors[j],.79,1.14);edge(a,b,(i*.33+j*.13+t*.32)%1,colors[j]);
      }
      glow(...a,12,colors[i%4],.89);dot(...a,1.96,'#fff');
    });
  }
  const art={S:record,A:machine,M:network,U:dimension};
  function render(){
    if(!w||!h||r<=0)return;
    ctx.clearRect(-w/2,-center,w,h);
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=1;i<122;i++){
      const x=((i*.618+t*.002)%1-.5)*w+sx*(i%8),y=(i*.75487%1)*h-center+sy*(i%8);
      const a=.5+.49*sin(i*14+t*1.56);
      dot(x,y,i%7?.6:1.05,'#ffefff',a*.82);
      if(i%16===0)glow(x,y,a*6,'#f5d4fa',a);
    }
    if(shock>.01){
      ctx.beginPath();ctx.arc(0,0,(1-shock)*w*.56,0,circle);stroke('#ffeeed',shock*.76,1+shock);
    }
    ctx.globalCompositeOperation='source-over';
    art[key]();
    ctx.restore();
  }
  function tick(now){
    raf=0;
    if(!motionAllowed()||still())return;
    if(now-last>=25){
      const dt=min(.06,(now-last)*.001);last=now;t+=dt;
      sx+=(tx-sx)*(1-exp(-dt*6));sy+=(ty-sy)*(1-exp(-dt*6));
      shock*=exp(-dt*3.8);render();
    }
    raf=requestAnimationFrame(tick);
  }
  function run(){
    cancelAnimationFrame(raf);
    if(motionAllowed()){render();if(!still())raf=requestAnimationFrame(tick)}
  }
  document.addEventListener('visibilitychange',run);
  window.addEventListener('scenechange',run);
  if(window.ResizeObserver)new ResizeObserver(size).observe(sky);
  else window.addEventListener('resize',size);
})();
