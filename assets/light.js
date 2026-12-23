/* Tide. Three glass sculptures lofted on the same closed grid.
   The two original exposures supply the sky, water and iridescent enamel.
   Keep them as the poster until a complete frame has been painted. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement, canvas = $('#ocean'), hero = $('.hero');
  const controls = $('#collection'), handle = $('.turntable');
  const still = () => root.classList.contains('still');
  const dark = () => root.dataset.theme === 'dark';
  const {PI,sin,cos,min,max,exp,hypot} = Math, tau = 2*PI;
  // The bass envelope of the 18-second Chlorophilia loop, measured at 10 Hz.
  // Sampling the audio clock leaves the native player and its output untouched.
  const music=$('#music');
  const envelope=Uint8Array.from('cefffffeffdb99998887777777777767666677788887776666666665555afebeda888566555555556666666655555555666666666555444444445669ffffdba9abbaaaaaaaabaababa9aa8897877777676554433221110000000',c=>parseInt(c,16));
  let sound=0;
  function followScore(dt){
    const sample=music.currentTime*10, i=Math.floor(sample)%envelope.length;
    const mix=sample%1;
    const rms=music.paused?0:(envelope[i]*(1-mix)+envelope[(i+1)%envelope.length]*mix)/15;
    sound+=(rms-sound)*(1-exp(-dt*(rms>sound?14:4)));
  }
  const gl = canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'});
  const poster = () => {
    canvas.classList.remove('ready');
    hero.classList.add('soft-motion');
    handle.hidden = controls.hidden = true;
  };
  if (!gl || !window.ResizeObserver || !window.IntersectionObserver) return poster();

  // Conch. Each station describes a section through the lip and inner whorl.
  // x/y at the lip, x/y at the bore, depth of section, bend, front/back offset.
  const ribs = [
    [426,247,826,311,31,-85,-34], [433,194,811,301,50,-61,-24],
    [475,158,801,291,71,-37,-13], [526,154,795,280,79,-17,-7],
    [564,92,792,263,88,-15,9], [611,74,792,252,92,1,15],
    [645,76,796,242,95,7,17], [692,38,802,235,91,17,21],
    [736,34,810,228,84,22,24], [780,21,820,222,82,32,27],
    [831,37,832,217,81,37,23], [868,41,848,212,76,40,14],
    [942,21,861,214,72,41,-5], [1007,35,871,219,61,46,-18],
    [1061,77,878,222,55,47,-30], [1076,138,882,225,46,53,-43],
    [1048,183,888,230,34,66,-59], [1015,155,892,235,28,45,-49],
    [964,148,897,242,38,22,-7], [995,203,901,254,51,7,23],
    [985,263,901,274,60,-2,42], [948,315,890,295,60,-12,56],
    [889,360,876,307,54,-19,67], [810,386,860,314,49,-27,79],
    [732,379,851,316,45,-33,74], [663,357,844,316,41,-39,51],
    [590,311,837,315,38,-39,25], [499,251,832,314,30,-42,-12]
  ];
  function section(u,k){
    const n=ribs.length, p=u*n, i=Math.floor(p), t=p-i;
    const a=ribs[(i+n-1)%n][k],b=ribs[i%n][k],c=ribs[(i+1)%n][k],d=ribs[(i+2)%n][k];
    return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
  }
  const conch = (u,v,ring) => {
    const a=u*tau, b=v*tau, f=.5-.5*cos(b);
    const [x,y,ix,iy,radius,bow,depth]=ring;
    const dx=x-ix,dy=y-iy;
    const bend=bow*4*f*(1-f)/hypot(dx,dy);
    const ridge=cos(35*a+2*sin(4*a)+1.75*sin(b)+f*2);
    const flute=(ridge+.24*cos(70*a+4*sin(4*a)+3.5*sin(b)+4*f));
    const width=f+.009*flute*f;
    return [ix+dx*width+dy*bend-758,iy+dy*width-dx*bend-206,
      depth*(.45+.55*f)+sin(b)*(radius+flute*2.1)];
  };
  // A double crown of overlapping pleats, with a twist between root and petal.
  const bloom = (u,v) => {
    const b=tau*v,f=.5-.5*cos(b),a=tau*u;
    const vein=cos(11*a+.5*sin(b)),tip=.5+.5*vein;
    const r=42+f*(84+50*tip+9*cos(22*a))+11*sin(11*a)*sin(b);
    const sweep=a+.91*f+.14*sin(b)+.14*sin(11*a)*f;
    return [1.32*r*cos(sweep),r*sin(sweep),
        62*sin(b)+41*sin(11*a+.32)*f+24*cos(5*a+2*f)+9*cos(33*a)*sin(b)];
  };
  // Transport the cross section along a trefoil's tangent and binormal.
  function knot(u,v) {
    const a=u*tau+.52,b=v*tau+3*a;
    const x=sin(a)+2*sin(2*a),y=cos(a)-2*cos(2*a);
    const tx=cos(a)+4*cos(2*a),ty=-sin(a)+4*sin(2*a),tz=-3.6*cos(3*a);
    const h=hypot(tx,ty), len=hypot(h,tz), radius=38+2.8*cos(9*b)+5*sin(3*a+1);
    const c=cos(b)*radius/h,s=sin(b)*radius/len;
    return [1.46*(x*50+c*ty+s*tx*tz/h),y*50-c*tx+s*ty*tz/h+13,
            -80*sin(3*a)-s*h];
  }
  const shapes=[conch,bloom,knot], names=['Conch','Bloom','Knot'];
  const columns=336,rows=80,stride=6;
  const indices=new Uint16Array(columns*rows*6);
  const models=shapes.map(()=>new Float32Array(columns*rows*stride));
  function build(){
    const index=(x,y)=>(x+columns)%columns*rows+(y+rows)%rows;
    const rings=Array.from({length:columns},(_,i)=>ribs[0].map((_,k)=>section(i/columns,k)));
    for(let i=0;i<columns;i++) for(let j=0;j<rows;j++){
      const p=index(i,j),q=index(i+1,j),r=index(i,j+1),s=index(i+1,j+1);
      indices.set([p,r,q,q,r,s],p*6);
      for(let k=0;k<models.length;k++)models[k].set(shapes[k](i/columns,j/rows,rings[i]),p*stride);
    }
    for(const data of models){
      for(let i=0;i<columns;i++) for(let j=0;j<rows;j++){
        const p=index(i,j)*stride;
        const a=index(i+1,j)*stride,b=index(i-1,j)*stride,c=index(i,j+1)*stride,d=index(i,j-1)*stride;
        const x=data[a]-data[b],y=data[a+1]-data[b+1],z=data[a+2]-data[b+2];
        const X=data[c]-data[d],Y=data[c+1]-data[d+1],Z=data[c+2]-data[d+2];
        const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X,l=hypot(nx,ny,nz)||1;
        data[p+3]=nx/l;data[p+4]=ny/l;data[p+5]=nz/l;
      }
    }
  }

  const quad=`
    attribute vec2 point;
    varying vec2 uv;
    void main(){
      uv=vec2(point.x,-point.y)*.5+.5;
      gl_Position=vec4(point,0.,1.);
    }`;
  const common=`
    precision highp float;
    uniform sampler2D day,night;
    uniform float t, moon;
    vec3 plate(vec2 p){
      if(moon<.001)return texture2D(day,p).rgb;
      if(moon>.999)return texture2D(night,p).rgb;
      return mix(texture2D(day,p).rgb,texture2D(night,p).rgb,moon);
    }`;
  const sky=common+`
    varying vec2 uv;
    void main(){
      vec2 p=uv;
      vec3 field=plate(p);
      // Sample the open sky and cloud banks beside the sculpture. Keep the
      // horizon and water continuous, even when the piece is viewed edge-on.
      if(p.y<.791 && p.x>.225) {
        float k=smoothstep(.26,.94,p.x);
        vec3 dawn=mix(vec3(1.,.897,.855),vec3(.602,.663,.913),k);
        vec3 midnight=mix(vec3(.095,.068,.18),vec3(.376,.362,.616),k);
        vec3 zenith=mix(dawn,midnight,moon);
        vec3 low=mix(vec3(1.,.93,.846),vec3(.966,.788,.659),moon);
        vec3 mist=mix(vec3(.963,.836,.86),vec3(.443,.389,.626),moon);
        vec3 sky=mix(zenith,mist,smoothstep(.04,.71,p.y));
        float ray=atan(p.y+.22,p.x-.04);
        float beams=.5+.26*sin(ray*27.+t*.25)+.15*cos(ray*53.-t*.36)+.09*cos(ray*110.);
        float sun=1.-smoothstep(.16,.83,p.y);
        sky+=vec3(1.,.87,.81)*(.11+.045*moon)*beams*sun;
        sky=mix(sky,low,.61*exp(-abs(p.y-.69)*18.));
        float coast=smoothstep(.4,.68,p.y);
        float side=smoothstep(.62,.78,p.x)*(1.-smoothstep(.82,.964,p.x));
        vec3 clouds=plate(vec2(.075+.824*(p.x-.62),p.y));
        sky=mix(sky,clouds,side*coast*.77);
        vec3 shore=plate(vec2(.917+(p.x-.845)*.54,p.y));
        sky=mix(sky,shore,smoothstep(.81,.98,p.x)*smoothstep(.338,.53,p.y));
        vec3 sea=plate(vec2(.02+.417*(p.x-.225),p.y));
        sky=mix(sky,sea,smoothstep(.682,.70,p.y));
        float across=smoothstep(.225,.365,p.x)*(1.-smoothstep(.94,.99,p.x));
        field=mix(field,sky,across*(1.-smoothstep(.774,.791,p.y)));
      }
      gl_FragColor=vec4(field,1.);
    }`;

  const vertex=`
    attribute vec3 posA, posB, normA, normB;
    uniform float phase, t, pulse, zoom, size, spark, music;
    varying float brilliance;
    uniform vec2 tilt;
    varying vec3 N,P;
    varying vec2 enamel;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
      vec3 p=mix(posA,posB,phase);
      vec3 n=mix(normA,normB,phase);
      enamel=vec2(.659,.412)+p.xy/vec2(1150.,500.);
      float change=sin(phase*3.14159265);
      float phi=posA.x*.018+posA.y*.031;
      brilliance=.5+.5*cos(t*1.93+phi);
      brilliance=pow(brilliance,5.)*(.78+.32*music);
      gl_PointSize=max(1.,size*(.26+brilliance));
      p.z+=4.*music*sin(.018*p.y+.014*p.x+1.7*t);
      p.xy*=1.+.032*music;
      float wind=.04*sin(t*.63)+pulse*.10;
      float swirl=wind+.7*change;
      mat2 yaw=rot(tilt.x+.48*change);
      mat2 pitch=rot(tilt.y+.11*change);
      mat2 roll=rot(swirl);
      p.xz=yaw*p.xz; n.xz=yaw*n.xz;
      p.yz=pitch*p.yz; n.yz=pitch*n.yz;
      p.xy=roll*p.xy; n.xy=roll*n.xy;
      N=n;P=p;
      float depth=1.-p.z/1950.;
      vec2 screen=vec2(.660,.417+.013*sin(t*1.14)-.021*pulse)
                  +p.xy/vec2(1150.,500.)*zoom*(1.+.07*change)/depth;
      gl_Position=vec4((screen*2.-1.)*vec2(1.,-1.),-p.z*.002-.021*spark,1.);
    }`;
  const glass=common+`
    uniform float ink,pulse,spark,music;
    varying float brilliance;
    uniform vec2 light;
    varying vec3 N,P;
    varying vec2 enamel;
    float sq(float s){return s*s;}
    float shine(float x){float s=sq(sq(x));return sq(sq(s));}
    void main(){
      if(spark>.5){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float r=length(q);
        float crosslight=exp(-72.*min(q.x,q.y))*(1.-smoothstep(0.,1.,r));
        float f=exp(-r*r*280.)+crosslight*.92+.27*exp(-r*r*9.);
        gl_FragColor=vec4(vec3(1.,.84,.63)*f*brilliance,1.);
        return;
      }
      vec3 eye=normalize(vec3(-P.xy,1950.-P.z));
      vec3 n=normalize(N);
      if(dot(n,eye)<0.)n=-n;
      float grazing=1.-clamp(dot(n,eye),0.,1.);
      vec3 R=reflect(-eye,n),T=refract(-eye,n,.68);
      vec3 key=normalize(vec3(-.81+light.x,-.58+light.y,.55));
      float rim=sq(grazing);
      // Studio strip lights and spectral bands move with the surface normal.
      float slope=.61*R.y+.49*R.x-.24*R.z+.135*sin(t*.82);
      float arc=R.x*.68-R.y*.48+.3*R.z;
      float bridge=sin(slope*9.4+.0025*P.x+.59*t);
      float edge=shine(.5+.5*bridge);
      float strip=shine(.5+.5*cos(arc*12.5+P.y*.009-.53*t));
      vec3 lobe=vec3(.54,.34,.74)+.40*cos(vec3(.55,2.44,4.32)+R.x*3.+slope*2.9+ink);
      vec3 film=.65+.35*cos(vec3(.1,2.2,4.35)+arc*6.+T.x*7.+t*.56+ink);
      vec3 base=plate(enamel);
      vec3 transmitted=plate(vec2(.64,.34)+vec2(.158,.198)*T.xy+.098*R.xy);
      vec3 color=mix(base,transmitted,.30+.06*ink);
      color=mix(color,lobe,.29)+film*(.09+.07*strip);
      float pearl=.46+.48*n.z+.1*sin(.043*P.z+arc*4.)+.075*R.y;
      color*=pearl-.14*moon;
      color=mix(color,vec3(.36,.235,.53),.10+.08*moon);

      color+=vec3(1.,.88,.72)*(.235*edge+.18*strip+.12*rim);
      color+=vec3(.34,.68,1.)*.14*shine(.5+.5*sin(arc*8.-.54*t));
      float pin=shine(max(0.,dot(key,R)));
      float spec=shine(max(0.,dot(normalize(vec3(.65,.24,.72)),R)));
      color+=vec3(1.,.92,.81)*(.62*pin+.44*spec+.72*rim*rim);
      float sweep=shine(.5+.5*cos(.014*P.x+.009*P.y-.94*t+.75*R.x));
      color+=film*(sweep*(.16+.20*music)+pulse*.11)+vec3(.064,.042,.097)*moon;
      color+=vec3(1.,.94,.83)*.55*shine(grazing);
      color+=vec3(.069,.032,.0)*(1.-moon)+vec3(.05,.044,.022)*moon;
      // Roll off reflections before display clipping.
      color=min(color,vec3(.81))+.22*(1.-exp(-max(color-.81,vec3(0.))*4.7));
      gl_FragColor=vec4(color,1.);
    }`;

  const water=common+`
    varying vec2 uv;
    uniform sampler2D mirror;
    uniform float tap;
    uniform vec2 hit;
    void main(){
      vec2 p=uv, d=(p-hit)*vec2(2.3,1.);
      float wave=length(d)-tap*.48;
      float ring=exp(-wave*wave*330.)*max(0.,1.-tap*.57);
      float h=max(0.,p.y-.786),k=smoothstep(.786,.84,p.y);
      float a=sin(p.y*162.+cos(p.x*14.-t*.65)*3.+t*1.43)
           +.46*sin(p.y*369.+sin(p.x*27.+t*.61)*2.-t*1.67)
           +.23*sin(p.y*708.+cos(p.x*46.+t)*3.+t*2.01)
           +.76*sin(length((p-vec2(.66,.809))*vec2(1.,4.))*89.-t*2.);
      p+=k*vec2(.0018*a,.0023*a)+d*ring*sin(wave*74.)*.006;
      vec3 rgb=plate(p);
      vec2 image=vec2(p.x+a*(.002+.056*h),(h*2.38+.024+a*(.014+h*.24))/.61);
      vec3 reflection=texture2D(mirror,image).rgb;
      float pool=smoothstep(.36,.58,p.x)*(1.-smoothstep(.78,.94,p.x));
      rgb=mix(rgb,reflection,pool*k*(.36+.16*sin(a*5.))*(1.-1.7*h));
      rgb+=vec3(1.,.86,.74)*(.048*a*k+ring*.17);
      gl_FragColor=vec4(rgb,1.);
    }`;

  function program(vs,fs){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const u={},a={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(p,i).name;
      u[name]=gl.getUniformLocation(p,name);
    }
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){
      const name=gl.getActiveAttrib(p,i).name;
      a[name]=gl.getAttribLocation(p,name);
    }
    for(const [i,tex] of ['day','night','mirror'].entries())if(u[tex])gl.uniform1i(u[tex],i);
    return {p,u,a};
  }
  function buffer(data,target=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();
    gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);
    return b;
  }
  function texture(i){
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  }
  const photos=[$('#dawn'),$('#night')];
  let backdrop,object,ocean,triangle,buffers,facets,triangles;
  const gems=new Uint16Array(Array.from({length:48},(_,i)=>
    (i*7+3)*rows+[37,28,40,13,4,33][i%6]));
  let ready=false,visible=false,frame=0,last=0,time=0,moon=+dark(),tap=10;
  let source=0,destination=0,requested=0,progress=1;
  let tilt=0,angle=0,speed=0,press=null,turn=0,roll=0,impact=0;
  let mx=0,my=0,tx=0,ty=0,hitX=.66,hitY=.76;
  let zoom=.92,mirrorHeight=0,waterline=0,first=true;
  function resize(){
    if(!ready)return;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    const scale=min(devicePixelRatio||1,2.35,2048/max(w,1),Math.sqrt(2100000/max(w*h,1)));
    const width=max(1,Math.round(w*scale)),height=max(1,Math.round(h*scale));
    if(first||canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
      gl.viewport(0,0,width,height);
      mirrorHeight=Math.ceil(height*.61);
      waterline=Math.floor(height*.214);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,width,mirrorHeight,0,gl.RGB,gl.UNSIGNED_BYTE,null);
    }
    run();
  }
  function setup(){
    backdrop=program(quad,sky);object=program(vertex,glass);ocean=program(quad,water);
    triangle=buffer(new Float32Array([-1,-1,3,-1,-1,3]));
    buffers=models.map(data=>buffer(data));
    facets=buffer(gems,gl.ELEMENT_ARRAY_BUFFER);
    triangles=buffer(indices,gl.ELEMENT_ARRAY_BUFFER);
    photos.forEach((img,i)=>{
      texture(i);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    });
    texture(2);
    first=ready=true;
    resize();
  }
  function use(shader){
    gl.useProgram(shader.p);
    gl.uniform1f(shader.u.t,time);
    gl.uniform1f(shader.u.moon,moon);
    return shader.u;
  }
  function rectangle(shader){
    gl.bindBuffer(gl.ARRAY_BUFFER,triangle);
    gl.enableVertexAttribArray(shader.a.point);
    gl.vertexAttribPointer(shader.a.point,2,gl.FLOAT,false,0,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disableVertexAttribArray(shader.a.point);
  }
  function model(i,pos,norm){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);
    gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(norm);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(norm,3,gl.FLOAT,false,24,12);
  }
  function render(){
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use(backdrop);rectangle(backdrop);
    gl.enable(gl.DEPTH_TEST);
    const u=use(object),a=object.a,f=progress*progress*(3-2*progress);
    gl.uniform1f(u.phase,f);
    gl.uniform1f(u.spark,0);
    gl.uniform1f(u.music,sound);
    gl.uniform1f(u.size,min(116,canvas.width*.042));
    gl.uniform1f(u.ink,source+(destination-source)*f);
    gl.uniform1f(u.pulse,impact);
    gl.uniform1f(u.zoom,zoom);
    gl.uniform2f(u.tilt,turn,roll);
    gl.uniform2f(u.light,.72*mx,.63*my);
    model(source,a.posA,a.normA);model(destination,a.posB,a.normB);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    // Pinpricks of light stay on the same flutes as the sculpture turns.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.depthMask(false);
    gl.uniform1f(u.spark,1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,facets);
    gl.drawElements(gl.POINTS,gems.length,gl.UNSIGNED_SHORT,0);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    for(const location of Object.values(a))gl.disableVertexAttribArray(location);
    gl.disable(gl.DEPTH_TEST);
    // Capture the actual lower portion of the scene for the moving reflection.
    gl.activeTexture(gl.TEXTURE2);
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,waterline,canvas.width,mirrorHeight);
    gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,canvas.width,waterline);
    const sea=use(ocean);
    gl.uniform1f(sea.tap,tap);gl.uniform2f(sea.hit,hitX,hitY);
    rectangle(ocean);gl.disable(gl.SCISSOR_TEST);
    if(first){
      first=false;
      if(gl.getError()!==gl.NO_ERROR){ready=false;poster();return}
      controls.hidden=handle.hidden=false;
      canvas.classList.add('ready');hero.classList.remove('soft-motion');
    }
  }
  const allowed=()=>ready&&visible&&!document.hidden&&!document.querySelector('dialog[open]');
  function advance(elapsed){
    const dt=min(.10,elapsed);
    followScore(dt);
    time+=dt;tap+=dt;impact*=exp(-dt*2.6);
    if(progress===1 && destination!==requested){
      source=destination;destination=requested;progress=0;
    }
    progress=min(1,progress+elapsed*(destination===requested?.82:2.5));
    const ease=1-exp(-dt*5);
    mx+=(tx-mx)*ease;my+=(ty-my)*ease;
    moon+=(Number(dark())-moon)*ease;
    if(!press){
      speed*=exp(-3.8*dt);
      angle+=speed*dt;
      const rest=Math.round(angle/tau)*tau;
      angle+=(rest-angle)*(1-exp(-dt*.87));
      tilt*=exp(-2*dt);
    }
    const travel=min(1,max(0,scrollY/max(1,hero.offsetHeight)));
    const yaw=.34*sin(time*.57)+.09*sin(time*.97)+mx*.34+angle+travel*1.15;
    const pitch=.13*cos(time*.72)-my*.15+tilt;
    const blend=1-exp(-dt*(press?21:8));
    turn+=(yaw-turn)*blend;roll+=(pitch-roll)*blend;
    zoom=.925-.092*Math.abs(sin(roll))-.035*impact;
  }
  function tick(now){
    frame=0;
    if(!allowed())return;
    if(!still()){
      frame=requestAnimationFrame(tick);
      if(last&&now-last<14.85)return;
      advance(last?(now-last)*.001:0);
      last=now;
    }else moon=+dark();
    render();
  }
  function run(){
    if(frame)cancelAnimationFrame(frame);
    frame=last=0;
    if(allowed())frame=requestAnimationFrame(tick);
  }
  function select(delta){
    requested=(requested+delta+models.length)%models.length;
    $('#form-name').textContent=names[requested];
    // Settle on the nearest face after a visitor has spun the piece.
    turn-=Math.round(turn/tau)*tau;
    speed=angle=tilt=0;
    if(still()){
      source=destination=requested;progress=1;turn=roll=impact=0;zoom=.92;
    }else impact=.6;
    run();
  }
  $('#prev-form').onclick=()=>select(-1);
  $('#next-form').onclick=()=>select(1);
  controls.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();select(e.key==='ArrowRight'?1:-1);
    }
  });
  handle.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    handle.setPointerCapture(e.pointerId);
    press={x:e.clientX,y:e.clientY,id:e.pointerId,start:angle,last:angle,stamp:e.timeStamp};
    speed=0;
  };
  handle.onpointermove=e=>{
    const box=handle.getBoundingClientRect();
    if(!press){
      if(e.pointerType==='mouse'){
        tx=2*(e.clientX-box.left)/box.width-1;ty=2*(e.clientY-box.top)/box.height-1;
      }
      return;
    }
    if(press.id!==e.pointerId)return;
    angle=press.start+tau*(e.clientX-press.x)/box.width;
    tilt=max(-.49,min(.49,(e.clientY-press.y)/box.height*1.5));
    speed=max(-5,min(5,(angle-press.last)*1000/max(12,e.timeStamp-press.stamp)));
    press.stamp=e.timeStamp;press.last=angle;
    if(still()){turn=angle;roll=tilt;run()}
  };
  handle.onpointerleave=()=>{tx=ty=0};
  handle.onpointerup=e=>{
    if(!press||e.pointerId!==press.id)return;
    const moved=hypot(e.clientX-press.x,e.clientY-press.y);
    if(e.timeStamp-press.stamp>90)speed=0;
    press=null;
    if(moved<6)select(1);
  };
  handle.onlostpointercapture=()=>{press=null};
  hero.addEventListener('pointerdown',e=>{
    if(still()||e.target.closest('button,a'))return;
    const r=canvas.getBoundingClientRect();
    hitX=(e.clientX-r.left)/r.width;hitY=(e.clientY-r.top)/r.height;
    tap=0;impact=.9;
  },{passive:true});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();ready=false;poster();run();
  });
  const fail=err=>{ready=false;poster();console.warn('Glass sculpture unavailable',err)};
  canvas.addEventListener('webglcontextrestored',()=>{try{setup()}catch(err){fail(err)}});
  window.addEventListener('scenechange',run);
  document.addEventListener('visibilitychange',run);
  window.addEventListener('pageshow',run);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()}).observe(hero);
  new ResizeObserver(resize).observe(canvas);
  const dialogs=new MutationObserver(run);
  document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
  Promise.all(photos.map(img=>img.decode())).then(()=>{build();setup()}).catch(fail);
})();
