/* Miniature scenes composed in the coordinates of each print. The canvas lives
   inside .art, under the captions and above the photograph. */
(() => {
  'use strict';
  const grid = document.querySelector('.exhibits');
  if (!grid || !window.IntersectionObserver || !window.ResizeObserver) return;
  const {PI, sin, cos, pow, min, max} = Math, tau = PI * 2;
  const ice = '#e7f4ff', pearl = '#ffffff', sun = '#fff1be';
  let c;
  function point(x,y,r,color=pearl,alpha=1) {
    c.fillStyle=color;c.globalAlpha=alpha;
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function stroke(color,alpha,width=.7) {
    c.strokeStyle=color;c.globalAlpha=alpha;c.lineWidth=width;c.stroke();
  }
  function ring(x,y,r,color,alpha,thickness=.7) {
    c.beginPath();c.arc(x,y,r,0,tau);stroke(color,alpha,thickness);
  }
  // Reuse the same soft radial light at different scales and opacities.
  const flares=new Map();
  function glow(x,y,r,color,alpha) {
    let sprite=flares.get(color);
    if(!sprite) {
      sprite=document.createElement('canvas');sprite.width=sprite.height=96;
      const ctx=sprite.getContext('2d'), light=ctx.createRadialGradient(48,48,0,48,48,48);
      light.addColorStop(0,color);light.addColorStop(.35,color+'77');light.addColorStop(1,color+'00');
      ctx.fillStyle=light;ctx.fillRect(0,0,96,96);flares.set(color,sprite);
    }
    c.globalAlpha=alpha;c.drawImage(sprite,x-r,y-r,2*r,2*r);
  }
  function sparkle(x,y,r,color=pearl,alpha=1) {
    glow(x,y,r*2,color,alpha*.56);
    c.fillStyle=color;c.globalAlpha=alpha;
    c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-r*1.45);
    c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r*1.45);c.quadraticCurveTo(x,y,x-r,y);c.fill();
  }
  const ports=[[76,54,218,40,-43],[102,139,217,41,-53],[92,99,103,139,-7],
    [218,40,363,146,-56],[76,54,102,139,-25],[102,139,363,146,-61],[217,41,251,27,-12]];
  const hues=['#f2a1e7','#99e9ff','#ffd088','#c8b6ff'];
  const scenes={
    sky(t) {
      for(let i=0;i<7;i++) {
        const p=(i*.618+t*(.45+.1*(i%3)))%1;
        const x=160+(i*83%260)-p*154,y=3+(i*31%37)+p*78;
        const a=sin(PI*p)**3, n=32+35*a;
        const tail=c.createLinearGradient(x,y,x+n,y-n*.506);
        tail.addColorStop(0,pearl);tail.addColorStop(.33,'#fff0cbab');tail.addColorStop(1,'#edd8ff00');
        c.beginPath();c.moveTo(x,y);c.lineTo(x+n,y-n*.506);stroke(tail,a,1.55);
        sparkle(x,y,4,pearl,a);
      }
      for (const [x,y] of [[62,47],[98,27],[130,53],[206,12],[331,58]]) {
        sparkle(x,y,2+6*pow(.5+.5*sin(t*2+x),4),sun,.86);
      }
    },
    five(t) {
      // A pentagonal crown of tumbling, two-faced crystals.
      for(let i=0;i<10;i++) {
        const a=t*.56+i*tau/10,z=sin(a),x=200+cos(a)*112,y=104+z*47-cos(a)*31;
        const size=(i%2?7:12)*(1+.28*z),turn=cos(t*2+i)*size*.6;
        const opacity=.56+.34*z;
        c.save();c.translate(x,y);c.rotate(a+t*.45);
        for(let side of [-1,1]) {
          c.beginPath();c.moveTo(0,-size);c.lineTo(side*.66*size,0);c.lineTo(0,size);c.lineTo(turn,0);c.closePath();
          c.globalAlpha=opacity;c.fillStyle=hues[(i+(side+1)/2)%4];c.fill();stroke(pearl,opacity,.8);
        }
        c.restore();
      }
      sparkle(134,22,5+6*sin(t)**4);sparkle(278,134,5+5*cos(t)**4);
    },
    hypersigil(t) {
      const x=296,y=97;
      glow(x,y,42,'#ffbd69',.25+.22*cos(t*1.73));
      for(let j=0;j<3;j++){
        const a=t*(j===1?-.42:.28)+j*2.32,r=[39,76,89][j];
        c.beginPath();c.arc(x,y,r,a-.72,a);
        stroke(sun,.51,.82);
        sparkle(x+r*cos(a),y+r*sin(a),4.4+2*sin(a*4),sun,.93);
      }
      const knots=[[276,76],[316,76],[276,113],[316,113],[276,76]];
      for(let i=0;i<4;i++){
        const progress=(t*.47+i)%4,k=Math.floor(progress),f=progress-k;
        const [a,b]=knots[k], [x1,y1]=knots[k+1];
        point(a+(x1-a)*f,b+(y1-b)*f,1.55,pearl,.95);
      }
    },
    intertidal(t) {
      for(let i=0;i<32;i++){
        const f=(.618*i+t*(.064+.005*(i%4)))%1;
        const x=32+339*f,y=129-68*sin(f*5.65)+8*sin(f*34+t+i)+(i%7-3)*6;
        const alpha=sin(PI*f)*(.65+.34*cos(t+i));
        c.beginPath();
        c.moveTo(x-13,y+11*cos(f*5.65));c.quadraticCurveTo(x-7,y+4*cos(f*5.65),x,y);
        stroke(ice,alpha*.6,.81);point(x,y,1.35,pearl,alpha);
      }
    },
    along(t) {
      glow(224,68,48,'#ffb554',.33+.16*sin(t*.84));
      for(let i=0;i<16;i++){
        const p=(t*.22+i*.618)%1,x=225+sin(i*2.4)*p*49,y=143+p*32;
        c.beginPath();c.moveTo(x-7,y);c.lineTo(x+4+p*5,y);
        stroke(sun,.76*sin(p*PI),.97);
      }
      for(let i=0;i<4;i++){
        const p=(.42+.052*i+t*.032)%1;
        const x=p*400,y=52+cos(i*4)*12+4*sin(t*1.2+i),tip=3*sin(t*4+i);
        c.beginPath();c.moveTo(x-5,y-tip);c.quadraticCurveTo(x-2,y-2,x,y);
        c.quadraticCurveTo(x+2,y-2,x+5,y-tip);stroke('#1d2a4c',.84*sin(p*PI),.95);
      }
      sparkle(226,85,3.3,'#ffcd89',pow(.5+.5*cos(t*3),7));
    },
    symbiogenesis(t) {
      for(let i=0;i<22;i++) {
        const a=i*2.4+t*.065, wave=t*1.65+i, r=88+8*sin(wave);
        const x=191+r*cos(a),y=83+.85*r*sin(a);
        c.save();c.translate(x,y);c.rotate(a);
        const len=18+19*(1+cos(wave*.68)),bend=11*sin(wave*.8);
        c.beginPath();c.moveTo(-14,0);c.bezierCurveTo(10,bend,13,-bend,len,bend*.5);
        stroke(pearl,.46,.75);
        for(let k=0;k<3;k++) {
          const p=(t*.27+k*.333+i*.218)%1;
          point(p*len,bend*p*(3-9*p+6.5*p*p),.7+p*.7,pearl,sin(PI*p));
        }
        ring(len,bend*.5,2+sin(wave),pearl,.86);
        c.restore();
      }
    },
    kin(t) {
      for(let i=0;i<13;i++) {
        const phase=i*.56, crest=t*3-phase;
        const emit=pow(.5+.5*sin(crest),3);
        const xx=155+29*cos(phase),yy=65+22*sin(phase);
        glow(xx,yy,28,ice,.62*emit);
        const tipX=xx-65-10*cos(crest*.51),tipY=yy+87+17*cos(phase);
        const d=13*sin(t*1.8+phase);
        c.beginPath();c.moveTo(xx,yy);
        c.bezierCurveTo(xx+d-11,yy+36,tipX-8-d,tipY-49,tipX,tipY);
        stroke(ice,.18+.33*emit,.75);
        point(tipX,tipY,.95,pearl,.67);
      }
    },
    chakra(t) {
      const x=291,y=101;
      glow(x,y,95,'#ffb235',.21+.12*cos(t*1.7));
      for(let j=0;j<2;j++) {
        const r=79+j*13+2*sin(t*1.8+j);
        ring(x,y,r,sun,.62);
        c.beginPath();
        for(let i=0;i<=216;i++) {
          const a=tau*i/216,rr=r+7*sin(a*18+(j?1:-1)*t*2.7);
          c.lineTo(x+rr*cos(a),y+rr*sin(a));
        }
        stroke(sun,.72,.82);
      }
      [196,172,155,131,98,80,57].forEach((y,i)=>{
        const a=pow(.5+.5*cos(2.1*t-i*.89),5);
        glow(x,y,24,'#ffa445',a*.9);sparkle(x,y,11,sun,a);
      });
    },
    fractalize(t) {
      for(let i=0;i<14;i++) {
        const offset=i*.11;
        c.beginPath();
        for(let j=0;j<140;j++) {
          const a=j*.081+offset*.47, r=5+.0054*j*j+3*sin(a*4+t*1.8+offset*2);
          const x=111+r*cos(a+t*.34),y=116+r*.85*sin(a+t*.34);
          c.lineTo(x,y);
          if(j===Math.floor((i*.618+t*.15)%1*140)) {
            c.globalAlpha=.95;c.fillStyle=pearl;c.fillRect(x-1,y-1,2,2);
          }
        }
        stroke(i%3===0?'#bf8dd3':pearl,.29+.22*cos(t*1.65+offset*2),i%4===0?1.05:.58);
      }
    },
    sway(t) {
      glow(256,90,39,pearl,.28+.17*sin(t*1.4));
      for(let i=0;i<18;i++) {
        const p=(i*.618+t*.22)%1;
        const x=256+11*sin(53*p+i), y=117+74*p*p;
        c.beginPath();c.ellipse(x,y,4+p*42,.2+p*.9,0,0,tau);
        stroke(pearl,sin(PI*p)*.72,.9);
      }
      c.font='10px monospace';c.fillStyle=pearl;
      for(let i=0;i<28;i++) {
        const f=(i*.618+t*(.13+.012*(i%6)))%1;
        const x=48+f*292, y=28+i*17%53+f*40+sin(i+t*2)*10;
        c.globalAlpha=sin(f*PI)*.8;c.fillText('/~+.,:'[(Math.floor(t*3)+i)%6],x,y);
      }
    },
    'zodiac-isles'(t) {
      const x=200,y=124;
      for(let i=0;i<12;i++) {
        const angle=i*tau/12+t*.42;
        const r=38+6*cos(t*1.63)+sin(t*2+i)*3;
        sparkle(x+r*cos(angle),y+r*sin(angle),2.7+2.2*cos(i+t*2)**2,sun,.94);
      }
      ring(x,y,38+6*cos(t*1.63),sun,.55);
      for(let i=0;i<4;i++) {
        c.save();c.translate(x,y);c.rotate(i*PI/2);
        const p=(t*.36+i*.25)%1;
        glow(29+110*p,2*cos(p*8),14,'#ffde73',sin(p*PI)*.83);
        sparkle(29+110*p,2*cos(p*8),6,sun,sin(p*PI));c.restore();
      }
    },
    overshoot(t) {
      ports.forEach(([x,y,xx,yy,h],i)=>{
        const p=(i*.37+t*(.27+.06*(i%4)))%1,color=i%2?'#8ffff7':sun;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+xx)*.5,(y+yy)*.5+h,xx,yy);stroke(color,.35,.72);
        for(let j=0;j<12;j++) {
          const u=p-j*.007;
          if(u<0)break;
          const a=x+(xx-x)*u,b=y+(yy-y)*u+2*h*u*(1-u);
          if(!j)glow(a,b,8,color,.8);
          point(a,b,1.5-.09*j,color,1-j/12);
        }
        ring(x,y,p*12,color,1-p);
      });
    },
    chlorophilia(t) {
      // Follow the coiled stem from the eye of the fern to the outer fronds.
      for(let i=0;i<48;i++) {
        const p=(t*.122-i*.0018+1)%1,angle=p*10.7-1.8;
        const r=4+pow(p,2)*54;
        const a=angle+PI;
        const x=102+cos(a)*r,y=104+sin(a)*r;
        const strength=(1-i/48)*sin(p*PI);
        point(x,y,1.8-i*.024,'#d3fc82',strength);
        if(!i)glow(x,y,17,'#93ef50',strength);
      }
      for(let i=0;i<18;i++) {
        const a=4+i*.25,r=48+10*cos(i*.92);
        const f=pow(.5+.5*cos(t*1.65-i*.57),5);
        sparkle(106+r*cos(a),106+r*sin(a),3.2,'#ecffb6',f);
      }
    },
    'white-tara'(t) {
      glow(200,41,50,'#ffd783',.36+.28*cos(t*1.51));
      for(let i=0;i<20;i++) {
        const a=i*tau/20+t*.21;
        sparkle(200+cos(a)*48,41+sin(a)*48,2.4+sin(i+t*2),sun,.91);
      }
      for(let side of [-1,1]) {
        for(let i=0;i<7;i++) {
          c.beginPath();
          for(let j=0;j<34;j++) {
            const p=j/33;
            const x=200+side*(100+p*18*sin(p*9-t*1.6+i*.17)+p*7*cos(p*16+t));
            c.lineTo(x,137-135*p);
          }
          stroke(sun,.19,1.2);
        }
        glow(200+side*100,137,17+3*cos(t*5+side),'#ffb53f',.89);
      }
    },
    utopia(t) {
      c.font='8px monospace';c.fillStyle=pearl;
      for(let i=0;i<21;i++) {
        const f=(i*.618+t*(.15+.035*(i%4)))%1, x=57+((i*73)%286),y=183-f*144;
        for(let j=0;j<7;j++) {
          c.globalAlpha=sin(PI*f)*(1-j/7)*.74;
          c.fillText('░:·+▪/|='[(i+j+Math.floor(t*4))%8],x,y+j*7);
        }
      }
    }
  };

  const visible=new Set(), works=new Map();
  let raf=0,clock=0,last=0;
  const paused=()=>grid.dataset.mode!=='gallery'||document.documentElement.classList.contains('still');
  const running=()=>visible.size && !document.hidden && !paused() && !document.querySelector('dialog[open]');
  function fit(work) {
    const {art,img,id,canvas,ctx}=work;
    const w=art.clientWidth,h=art.clientHeight;
    if(!img.naturalWidth || !w || !h)return;
    const dpr=min(devicePixelRatio || 1,1.75,720/w);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const ratio=img.naturalWidth/img.naturalHeight;
    const sigil=id==='hypersigil';
    const width=sigil?2*w:(id==='five'?min:max)(w,h*ratio),height=width/ratio;
    const anchor=({'kin':.47,chlorophilia:.34,fractalize:.38,hypersigil:.44})[id]??.5;
    const scale=dpr*width/(ratio===1?240:400);
    ctx.setTransform(scale,0,0,scale,(sigil?-.98*w:(w-width)*.5)*dpr,(h-height)*anchor*dpr);
    ctx.lineCap='round';ctx.lineJoin='round';work.ready=true;
    paint(work);
  }
  function paint(work) {
    if(!work.ready)return;
    c=work.ctx;
    c.clearRect(-20,-120,440,480);
    scenes[work.id](clock+work.offset);
  }
  function draw(now) {
    raf=0;
    if(!running())return;
    if(now-last>=32) {
      clock+=min(.065,(now-last)*.001);last=now;
      visible.forEach(paint);
    }
    raf=requestAnimationFrame(draw);
  }
  function refresh() {
    const hide=paused();
    for(const work of works.values())work.canvas.hidden=hide;
    if(raf)cancelAnimationFrame(raf);
    raf=0;
    if(running())raf=requestAnimationFrame(draw);
  }
  const viewport=new IntersectionObserver(entries=>{
    for(const e of entries) {
      const work=works.get(e.target);
      if(e.isIntersecting){
        visible.add(work);
        if(!work.ready)fit(work);
      }else{
        visible.delete(work);
        work.ready=false;
        work.canvas.width=work.canvas.height=1;
      }
    }
    refresh();
  },{rootMargin:'50px 0px'});
  const sizes=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const work=works.get(target);
      if(visible.has(work))fit(work);
    }
  });
  for(const link of grid.querySelectorAll('.exhibit > a')) {
    const id=link.parentElement.dataset.id, art=link.querySelector('.art'),img=art?.querySelector('img');
    if(!img || !Object.hasOwn(scenes,id))continue;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)continue;
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mask-image:linear-gradient(#000 55%,transparent 80%);transition:transform .9s cubic-bezier(.22,.61,.36,1)';
    const work={id,art,img,canvas,ctx,offset:works.size*.7};
    works.set(art,work);art.append(canvas);
    img.addEventListener('load',()=>{if(visible.has(work))fit(work)});
    link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')canvas.style.transform='scale(1.045)'});
    link.addEventListener('pointerleave',()=>canvas.style.transform='');
    viewport.observe(art);sizes.observe(art);
  }
  const changes=new MutationObserver(refresh);
  changes.observe(grid,{attributes:true,attributeFilter:['data-mode']});
  document.querySelectorAll('dialog').forEach(dialog=>changes.observe(dialog,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('scenechange',refresh);
  refresh();
})();
