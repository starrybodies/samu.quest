/* A common set of sixteen fluted glass ribbons runs through the five studies.
   The vertex stage bends the entire cross-section into each new surface. */
(() => {
  'use strict';
  const vertex = `
    precision highp float;
    attribute vec3 param;
    uniform vec2 turn, scale;
    uniform float time, from, to, tween, pixels;
    varying vec3 normal, position;
    varying vec2 uv;
    varying float shine;

    const float pi=3.14159265;
    mat2 rot(float a) {
      float c=cos(a), s=sin(a);
      return mat2(c,s,-s,c);
    }
    vec3 surface(float id, float u, float v){
      float a=pi*u;
      if(id<.5){
        // A crest travels diagonally across the glass as the leading edge curls.
        float phase=a*1.28-1.8*v-time*.72;
        float crest=.39*sin(phase)+.13*sin(2.*phase-.8);
        float swell=.13*sin(a*.83+v*2.7+time*.55);
        return vec3(1.25*u-.14*crest+.12*v,
                    .89*(crest+swell)+.32*v, .55*v-.2*crest);
      }
      if(id<1.5){
        float lat=1.57*v, lon=a+time*.23+v*.42;
        vec3 p=.85*vec3(cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon));
        p.xy=rot(.4)*p.xy;
        return p;
      }
      if(id<2.5){
        float p=6.25*u+v*1.65-time*1.05;
        float env=.72-.59*u*u;
        float signal=.72*sin(p)+.25*cos(p*2.-v*3.)+.125*sin(p*4.+v*2.);
        return vec3(1.29*u,env*signal+.14*v,.64*v+.14*sin(p+v));
      }
      if(id<3.5){
        // A loop of folded paper. The returning stroke goes behind the first.
        float twist=.83*sin(a*2.+time*.61);
        vec2 pen=vec2(1.03*sin(a),.51*sin(2.*a));
        vec2 axis=normalize(vec2(-1.02*cos(2.*a),1.03*cos(a)));
        return vec3(pen+.26*v*axis*cos(twist),.55*cos(a)+.26*v*sin(twist));
      }
      float angle=a+time*.17;
      float fold=7.*a+v*1.1+.3*sin(time*.8);
      float radius=.57+.145*cos(fold)+.20*v;
      vec3 flower=vec3(radius*cos(angle),radius*sin(angle),.25*sin(fold)+.31*v);
      flower.x*=1.12;
      return flower;
    }
    vec3 morph(float u, float v){
      vec3 p=surface(from,u,v);
      if(tween>0.) p=mix(p,surface(to,u,v),tween);
      return p;
    }
    vec3 rotateView(vec3 p){
      p.xz=rot(turn.x)*p.xz;
      p.yz=rot(turn.y)*p.yz;
      return p;
    }
    void main(){
      float u=param.x, v=param.y, angle=param.z;
      shine=0.;
      bool star=angle>10.;
      if(star){
        float phase=fract((v+1.)*5.786+time*.085+u);
        u=phase*2.-1.;
        angle=1.57;
        shine=sin(pi*phase)*(.45+.55*pow(.5+.5*sin(time*2.7+v*84.),4.));
      }
      // Local frame and an elliptical, variable-width cross section. Adjacent
      // ribbons stay separate even where the atlas converges at its poles.
      vec3 mid=morph(u,v);
      vec3 tangent=normalize(morph(u+.001,v)-mid);
      vec3 across=(morph(u,v+.002)-mid)*.5e3;
      vec3 up=normalize(cross(tangent,across));
      vec3 side=normalize(cross(up,tangent));
      float width=max(.004,length(cross(tangent,across))*.058);
      float thick=min(width*.59,.025);
      vec3 p=mid+.058*cos(angle)*across+thick*sin(angle)*up;
      if(star) p.z+=.033;
      normal=rotateView(normalize(side*thick*cos(angle)+up*width*sin(angle)));
      position=rotateView(p);
      position.y+=.026*sin(time*.85);
      uv=vec2(u,v);
      gl_Position=vec4(position.xy*scale,-position.z*.45,1.-position.z*.13);
      gl_PointSize=pixels*(6.+shine*15.);
    }
  `;
  const fragment = `
    precision highp float;
    varying vec3 position,normal;
    varying vec2 uv;
    varying float shine;
    uniform float time, night;
    uniform bool stars;
    vec3 spectrum(float a){
      return .5+.5*cos(a+vec3(0.,2.1,4.2));
    }
    void main(){
      if(stars){
        vec2 d=abs(gl_PointCoord-.5)*2.;
        float ray=max(0.,1.-length(d));
        float spark=ray*ray*.44+ray/(.65+min(d.x,d.y)*35.);
        gl_FragColor=vec4(1.,.98,.87,shine*min(spark*1.9,1.));
        return;
      }
      vec3 N=normalize(normal);
      vec3 eye=normalize(vec3(-position.xy*.13,1.-position.z*.13));
      float fresnel=pow(1.-abs(dot(N,eye)),2.);
      vec3 R=reflect(-eye,N);
      float u=uv.x,v=uv.y;
      float path=position.x*2.2-position.y*1.4+v*.69;
      float a=path+sin(time*.38)+R.y*1.88+R.x*.74;
      // Cool sky, rose horizon and narrow studio lights reflected in the glass.
      vec3 tint=spectrum(a+2.2);
      vec3 sky=mix(vec3(.18,.21,.55),vec3(.94,.57,.55),smoothstep(-.7,.4,R.y));
      float transmission=.5+.5*cos(path*3.8+R.y*5.7+time*.54);
      vec3 base=mix(sky,vec3(.04,.12,.32)+vec3(.75,.51,.68)*tint,.48);
      base=mix(base,vec3(.99,.73,.46),.34*pow(.5+.5*sin(3.*a),4.));
      base*=.77+.19*position.z+.20*R.z+.23*transmission;
      base=mix(base,vec3(.96,.82,.89),.11+.18*night);
      float panel=abs(dot(R,vec3(-.43,.84,.33))+.12*sin(time*.4));
      float light=.33*exp(-panel*panel*42.)+.59*exp(-panel*panel*820.);
      float flash=.5+.5*cos(4.7*path+R.z*7.-time*1.17);
      float edge=.28*fresnel+.19*pow(flash,8.);
      float caustic=pow(.5+.5*cos(9.*a+.86*sin(12.*u-time)),12.);
      vec3 glow=vec3(1.,.95,.84)*(light+edge)+spectrum(a*2.)*.32*caustic;
      vec3 color=min(vec3(1.),base+glow);
      float alpha=.89+.11*fresnel;
      gl_FragColor=vec4(color*alpha,alpha);
    }
  `;

  window.createStudyGlass = (base,studies) => {
    const ids=studies.map(el=>Math.max(0,['salish-sea','sphere','monitor','reword','noog'].indexOf(el.dataset.study)));
    const layer=document.createElement('canvas');
    layer.style.cssText='position:absolute;pointer-events:none';
    layer.setAttribute('aria-hidden','true');
    const gl=layer.getContext('webgl',{alpha:true,depth:true,antialias:true,powerPreference:'low-power'});
    if(!gl) return null;
    let program,uniforms,triangles,points,pixels,ready=false;
    function build(){
      program=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      uniforms={};
      for(const name of ['time','turn','scale','pixels','night','from','to','tween','stars']){
        uniforms[name]=gl.getUniformLocation(program,name);
      }
      const params=[],indices=[];
      const steps=matchMedia('(max-width:760px)').matches?112:168, sides=10;
      for(let row=0;row<16;row++){
        const v=(row+.5)/8-1;
        for(let i=0;i<=steps;i++) for(let j=0;j<sides;j++){
          const k=params.length/3, next=j===sides-1?k-j:k+1;
          params.push(i/steps*2-1,v,2*Math.PI*j/sides);
          if(i<steps)indices.push(k,next,k+sides,k+sides,next,next+sides);
        }
      }
      points=params.length/3;
      for(let j=0;j<16;j++) params.push(0,(j+.5)/8-1,12);
      triangles=indices.length;
      const attr=gl.getAttribLocation(program,'param');
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(params),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      gl.enable(gl.DEPTH_TEST);
      return true;
    }
    function resize(){
      const w=base.clientWidth,h=base.clientHeight;
      // Supersample tightly spaced highlights on standard density displays.
      pixels=Math.min(1100/Math.max(1,w),Math.max(1.5,Math.min(2,devicePixelRatio||1)));
      layer.width=Math.round(w*pixels);layer.height=Math.round(h*pixels);
      Object.assign(layer.style,{left:base.offsetLeft+'px',top:base.offsetTop+'px',width:w+'px',height:h+'px'});
      gl.viewport(0,0,layer.width,layer.height);
    }
    ready=build();
    if(!ready)return null;
    base.after(layer);
    resize();
    layer.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;layer.hidden=true});
    layer.addEventListener('webglcontextrestored',()=>{ready=build();resize()});
    return {
      resize,
      draw(t,a,b,f,yaw,pitch,night){
        if(!ready||!layer.width||!layer.height) return false;
        if(layer.hidden)layer.hidden=false;
        const u=uniforms,w=layer.width,h=layer.height,scale=Math.min(w*.665,h*.916);
        gl.uniform1f(u.time,t);
        gl.uniform2f(u.turn,yaw,pitch);
        gl.uniform2f(u.scale,scale/w,scale/h);
        gl.uniform1f(u.pixels,pixels);
        gl.uniform1f(u.night,+night);
        gl.uniform1f(u.from,ids[a]);
        gl.uniform1f(u.to,ids[b]);
        gl.uniform1f(u.tween,f);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.uniform1i(u.stars,0);
        gl.drawElements(gl.TRIANGLES,triangles,gl.UNSIGNED_SHORT,0);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(u.stars,1);
        gl.drawArrays(gl.POINTS,points,16);
        return true;
      }
    };
  };
})();
