/* The glass and sea share a coordinate system in both exposures.
   All effects are confined to the cover and stop offscreen. */
(() => {
  'use strict';
  const root = document.documentElement;
  const canvas = document.getElementById('ocean');
  const hero = document.querySelector('.hero');
  const viewer = document.getElementById('viewer');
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

    float wave(vec2 p) {
      return sin(p.y*210.+cos(p.x*12.-t)*4.+t*1.43)+
         .5*sin(p.y*470.+sin(p.x*38.+t*.7)*2.-t*1.96)+
         .25*sin(p.y*933.-cos(p.x*79.+t)*3.+t*2.2);
    }
    float spark(vec2 p, vec2 center, float phase){
      vec2 q=abs((p-center)*vec2(2.3,1.));
      float bright=pow(max(0.,sin(phase+t*1.6)),6.);
      float d=length(q);
      float ray=max(.0,1.-d*19.);
      return bright*(ray*ray/(1.+min(q.x,q.y)*1100.)+.5/(1.+d*d*11000.));
    }
    void main(){
      vec2 p=uv;
      float blueness=mixLight;
      vec2 mouse=cursor-vec2(.66,.42);
      vec2 delta=(p-pulse)*vec2(2.3,1.);
      float ring=length(delta)-tap*.51;
      float splash=exp(-ring*ring*350.)*max(0.,1.-tap*.56)*sin(64.*ring);
      p+=delta*vec2(.015,.038)*splash;
      float water=smoothstep(.767,.83,p.y);
      float spread=smoothstep(.69,.92,p.y);
      vec2 st=p;
      if(p.y>.68){
        vec2 q=(p-vec2(.677,.813))*vec2(1.,3.95);
        float basin=sin(length(q)*107.-t*2.4);
        float tide=wave(p)+basin*.54;
        p.y+=tide*.0031*spread;
        p.x+=.0027*spread*sin(p.y*265.+t);
      }
      // The surface tension converges on the narrow aperture of the shell.
      vec2 hub=vec2(.739,.534);
      vec2 d=(p-hub)*vec2(2.3,1.);
      float r=length(d);
      float glass=(1.-water)*smoothstep(.27,.46,p.x)*smoothstep(.0,.112,p.y);
      float swell=sin(t*.82);
      float twist=.024*sin(t*.59-r*5.2)+.014*cos(t*.82+d.y*8.)+.053*mouse.x*response;
      vec2 flow=vec2(-d.y,d.x)*twist;
      flow+=d*(.009*sin(7.4*r-t*.78)+.011*cos(t*.56));
      flow+=vec2(.013*sin(t*.55),.018*swell)-mouse*vec2(.05,.04)*response;
      float lens=exp(-22.*dot((p-cursor)*vec2(2.3,1.),(p-cursor)*vec2(2.3,1.)))*response;
      flow-=(p-cursor)*lens*.29;
      p+=flow*glass*vec2(.435,1.);
      float beam=sin(14.*r+2.*d.x-1.36*t+sin(10.*d.y+t*.44));
      vec2 refract=vec2(.00074,.00034)*(1.+beam+3.*lens)*glass;
      vec3 rgb;
      if(blueness<.001) rgb=texture2D(day,p).rgb;
      else if(blueness>.999) rgb=texture2D(night,p).rgb;
      else rgb=mix(texture2D(day,p).rgb,texture2D(night,p).rgb,blueness);
      if(glass>.0){
        vec3 offset=blueness<.5?texture2D(day,p+refract).rgb:texture2D(night,p+refract).rgb;
        rgb.rb=mix(rgb.rb,offset.rb,.42*abs(blueness*2.-1.));
      }
      float luma=dot(rgb,vec3(.2126,.7152,.0722));
      float caustic=pow(max(0.,beam),12.)*glass*(.064+mixLight*.085);
      rgb+=vec3(.94,.99,1.)*(caustic*luma+.083*lens+.08*abs(splash));
      rgb+=spread*.055*wave(st)*luma;
      float stars=spark(p,vec2(.586,.089),.1)+spark(p,vec2(.819,.05),1.7)
        +spark(p,vec2(.912,.36),3.4)+spark(p,vec2(.411,.311),5.)
        +spark(p,vec2(.647,.754),1.1)+spark(p,vec2(.77,.273),4.1)
        +spark(p,vec2(.461,.255),2.)+spark(p,vec2(.894,.507),.4);
      rgb+=stars*vec3(1.22,1.04,.8);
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
    if(now-last<1000/42)return;
    const dt=Math.min(.066,(now-last)*.001);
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
    if(still()||lost)canvas.classList.remove('ready');
    if(!active||lost||still()||!visible||document.hidden||viewer.open)return;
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
  hero.addEventListener('pointerdown',event=>{
    if(event.target.closest('button,a'))return;
    pointer(event);px=tx;py=ty;tap=0;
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
