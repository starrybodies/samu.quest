/* The glass and sea share a coordinate system in both exposures.
   All effects are confined to the cover and stop offscreen. */
(() => {
  'use strict';
  const root = document.documentElement;
  const canvas = document.getElementById('ocean');
  const hero = document.querySelector('.hero');
  const dark = () => root.dataset.theme === 'dark';
  const still = () => root.classList.contains('still');
  const gl = canvas.getContext('webgl', {alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
  const fallback = () => {
    canvas.classList.remove('ready');
    hero.classList.add('soft-motion');
  };
  if(!gl) return fallback();

  const vertex = `
    attribute vec2 point;
    varying vec2 uv;
    void main(){
      uv=vec2(point.x,-point.y)*.5+.5;
      gl_Position=vec4(point,0.,1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D day;
    uniform sampler2D night;
    uniform float t, mixLight, response, tap;
    uniform vec2 cursor, pulse;

    float shimmer(vec2 p, vec2 center, float phase){
      vec2 q=abs((p-center)*vec2(2.3,1.));
      float peak=max(0.,sin(phase+t*.91));
      float d=length(q);
      float ray=max(.0,1.-d*18.);
      return peak*peak*peak*peak*(ray*ray/(1.+min(q.x,q.y)*790.)+.50/(1.+d*d*8800.));
    }
    void main(){
      vec2 p=uv;
      vec2 metric=vec2(2.3,1.);
      vec2 delta=(uv-pulse)*metric;
      float ring=length(delta)-tap*.42;
      float pulseFade=exp(-ring*ring*205.)*max(0.,1.-tap*.45);
      float ripple=0.;

      // Only move samples well below the lowest point of the glass.
      // Long waves cross shorter ripples coming from its reflection.
      if(uv.y>.787){
        float water=smoothstep(.787,.887,uv.y);
        vec2 basin=(uv-vec2(.674,.819))*vec2(1.,3.95);
        float wave=sin(uv.y*165.+cos(uv.x*14.-t*.63)*3.+t*1.23)
          +.45*sin(uv.y*363.+sin(uv.x*24.+t*.73)*2.-t*1.47)
          +.27*sin(uv.y*505.-cos(uv.x*42.+t)*3.+t*1.79)
          +.72*sin(length(basin)*80.-t*1.84);
        ripple=water*wave;
        p.y+=ripple*.00098;
        p.x+=water*.00124*sin(uv.y*157.+t*.67);
        p+=water*delta*vec2(.003,.006)*pulseFade*sin(45.*ring);
      }
      vec3 rgb;
      if(mixLight<.001) rgb=texture2D(day,p).rgb;
      else if(mixLight>.999) rgb=texture2D(night,p).rgb;
      else rgb=mix(texture2D(day,p).rgb,texture2D(night,p).rgb,mixLight);

      // Trace broad, slow sweeps over the ridges. The sculpture, its opening
      // and the sky all retain their natural contours, even under the pointer.
      vec2 d=(uv-vec2(.739,.534))*metric;
      vec2 offset=(uv-cursor)*metric;
      float halo=exp(-17.*dot(offset,offset))*response;
      float glass=smoothstep(.30,.48,uv.x)*(1.-smoothstep(.76,.81,uv.y));
      float bow=length(d)*13.3+1.8*d.x+1.4*sin(d.y*3.2+t*.21)-t*.84;
      float glint=max(0.,cos(bow));
      float ridge=glint*glint*glint*glint;
      float luma=dot(rgb,vec3(.2126,.7152,.0722));
      float light=smoothstep(.37,.94,luma);
      vec3 prism=.86+.14*cos(bow*.45+vec3(.0,2.1,4.2));
      rgb+=prism*glass*light*(.112*ridge+.105*halo-.030);
      rgb+=.027*ripple*luma+vec3(1.,.91,.82)*pulseFade*.105;
      float stars=shimmer(p,vec2(.586,.089),.1)+shimmer(p,vec2(.819,.05),1.7)
        +shimmer(p,vec2(.912,.36),3.4)+shimmer(p,vec2(.411,.311),5.)
        +shimmer(p,vec2(.647,.754),1.1)+shimmer(p,vec2(.77,.273),4.1)
        +shimmer(p,vec2(.461,.255),2.)+shimmer(p,vec2(.894,.507),.4);
      rgb+=stars*vec3(1.08,.98,.8);
      gl_FragColor=vec4(rgb,1.);
    }`;
  const program=gl.createProgram();
  function compile(type,src) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return false;
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
    return true;
  }
  if(!compile(gl.VERTEX_SHADER,vertex)||!compile(gl.FRAGMENT_SHADER,fragment))return fallback();
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return fallback();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const point=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
  const u={};
  for(const key of ['day','night','mixLight','t','response','tap','cursor','pulse'])u[key]=gl.getUniformLocation(program,key);
  let visible=true, lost=false, active=false, frame=0, last=0, clock=0, blend=+dark(), tap=10;
  let x=.66,y=.42,tx=x,ty=y,px=x,py=y,hover=0,strength=0;
  function resize() {
    const ratio=Math.min(devicePixelRatio,1.65,2050/Math.max(1,canvas.clientWidth));
    canvas.width=Math.round(canvas.clientWidth*ratio);
    canvas.height=Math.round(canvas.clientHeight*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if(now-last<1000/60-1)return;
    const dt=Math.min(.05,(now-last)*.001);
    last=now;
    clock+=dt;
    tap=Math.min(10,tap+dt);
    const smooth=1-Math.exp(-dt*5.2);
    x+=(tx-x)*smooth;y+=(ty-y)*smooth;
    strength+=(hover-strength)*smooth;
    blend+=(Number(dark())-blend)*(1-Math.exp(-dt*4.7));
    gl.uniform1f(u.mixLight,blend);
    gl.uniform1f(u.t,clock);
    gl.uniform1f(u.response,strength);
    gl.uniform1f(u.tap,tap);
    gl.uniform2f(u.cursor,x,y);
    gl.uniform2f(u.pulse,px,py);
    gl.drawArrays(gl.TRIANGLES,0,3);
    canvas.classList.add('ready');
  }
  function run() {
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    if(still()||lost){blend=+dark();canvas.classList.remove('ready');}
    if(!active||lost||still()||!visible||document.hidden||document.querySelector('dialog[open]'))return;
    last=performance.now()-30;
    frame=requestAnimationFrame(tick);
  }
  function pointer(e) {
    const rect=canvas.getBoundingClientRect();
    tx=(e.clientX-rect.left)/rect.width;
    ty=(e.clientY-rect.top)/rect.height;
    hover=ty>=0&&ty<=1?1:0;
  }
  hero.addEventListener('pointermove',pointer,{passive:true});
  hero.addEventListener('pointerleave',()=>hover=0);
  hero.addEventListener('click',event=>{
    if(event.target.closest('button,a'))return;
    pointer(event);
    if(!hover || still())return;
    px=tx;py=ty;tap=0;
    if(event.pointerType!=='mouse')hover=0;
  },{passive:true});
  canvas.addEventListener('webglcontextlost',()=>{lost=true;run();fallback()});
  window.addEventListener('scenechange',run);
  document.addEventListener('visibilitychange',run);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(hero);
  new ResizeObserver(resize).observe(canvas);
  const images=['dawn','night'].map(id=>document.getElementById(id));
  Promise.all(images.map(img=>img.decode())).then(()=>{
    images.forEach((img,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.uniform1i(i?u.night:u.day,i);
    });
    resize();
    active=true;run();
  }).catch(fallback);
})();
