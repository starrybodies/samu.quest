// The sky follows the camera. The mountain silhouettes, embers and orrery stay in world space.
import { seeded, groundHeight, locations, doorway } from './island-ground.js';

const TAU = 2 * Math.PI;
export function horizon(T, scene, places) {
  const random = seeded(992113);
  const sky = new T.Mesh(new T.SphereGeometry(200,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{ clock:{value:0}, night:{value:0}, narrow:{value:0} },
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 dir;
    uniform float clock,night,narrow;
    float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float n(vec2 p){
      vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(dir);
      float h=max(0.,d.y);
      vec3 dusk=mix(vec3(1.,.784,.604),vec3(.953,.545,.637),smoothstep(0.,.18,h));
      dusk=mix(dusk,vec3(.40,.32,.67),smoothstep(.105,.365,h));
      dusk=mix(dusk,vec3(.058,.06,.245),smoothstep(.285,.78,h));
      vec3 col=mix(dusk,mix(vec3(.5,.36,.64),vec3(.038,.06,.217),smoothstep(0.,.36,h)),night);
      // Wide, wind-stretched banks of cirrus.
      vec2 uv=d.xz/(.07+h)*vec2(1.45,4.8)+clock*vec2(.027,.011);
      float f=.56*n(uv)+.25*n(2.2*uv)+.125*n(5.*uv)+.065*n(11.*uv);
      col=mix(col,mix(vec3(1.,.84,.70),vec3(.77,.57,.86),smoothstep(.12,.4,h)),
        smoothstep(.49,.82,f)*(.62-.37*night)*smoothstep(.01,.12,h));
      vec2 sp=vec2(atan(d.x,-d.z),d.y)*123.;
      float key=hash(floor(sp));
      col+=smoothstep(.975,1.,key)*(1.-smoothstep(0.,.17,length(fract(sp)-.5)))*
        (.67+.29*cos(clock*2.+key*1234.))*smoothstep(.05,.3,h+night*.14);
      // A pale ringed planet. Occlude the far half of the rings with the sphere.
      vec3 axis=normalize(vec3(mix(-.70,-.03,narrow),mix(.186,.24,narrow),-1.));
      vec3 u=normalize(cross(axis,vec3(0,1,0)));
      vec2 m=vec2(dot(d,u),dot(d,cross(u,axis)))/.070;
      if(dot(d,axis)>.91) {
        float r=length(m);
        col+=vec3(.22,.13,.05)*exp(-r*1.15);
        float ri=length(vec2(.932*m.x+.362*m.y,(-.362*m.x+.932*m.y)*4.5));
        float face=sqrt(max(0.,1.-r*r));
        float sun=clamp(dot(vec3(m,face),normalize(vec3(.9,.47,.24))),0.,1.);
        vec3 planet=mix(vec3(.81,.54,.76),vec3(1.,.94,.79),sqrt(sun));
        planet+=.016*cos(27.*(m.y-.38*m.x))+.055*pow(1.-face,3.);
        col=mix(col,planet,1.-smoothstep(.986,1.015,r));
        float ring=smoothstep(1.29,1.34,ri)*(1.-smoothstep(1.94,1.98,ri))*(.59+.15*cos(ri*43.));
        ring+=.9*(1.-smoothstep(.008,.034,abs(ri-2.10)));
        if(r>1.||m.y<m.x*.389)col=mix(col,vec3(1.,.925,.79),ring);
      }
      float glow=distance(d,normalize(vec3(.27,.115,-1.)));
      col+=mix(vec3(.36,.24,.12),vec3(.18,.28,.38),night)*exp(-glow*5.);
      col=mix(col,vec3(1.,.989,.87),1.-smoothstep(.043,.046,glow));
      gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)*.006,1.);
    }`
  }));
  sky.renderOrder = -20;
  scene.add(sky);
  // Two tiers of faceted distant peaks, with snow on the upper ridges.
  const verts=[], colors=[];
  function face(a,b,c,hex,k) {
    const col=new T.Color(hex).multiplyScalar(k);
    for(const p of [a,b,c]) {verts.push(...p);colors.push(col.r,col.g,col.b);}
  }
  for(let j=0;j<2;j++) {
    const count=131, ring=[];
    for(let i=0;i<count;i++){
      const a=i/count*TAU, r=(j?62:96)+random()*14;
      const h=(j?5:10)*(.76+.31*Math.cos(7*a)+.32*Math.sin(11*a)+.55*random());
      const at=(rad,y,angle=a)=>[Math.sin(angle)*rad,y,Math.cos(angle)*rad];
      ring.push([at(r-13,-2), at(r-3,h*.68,a+.012), at(r,h),h]);
    }
    const tint=j?'#5b5e99':'#ac83ae';
    for(let i=0;i<count;i++) {
      const a=ring[i], b=ring[(i+1)%count],k=.67+.42*random();
      face(a[0],b[0],a[1],tint,k);face(a[1],b[0],b[1],tint,k*.94);
      face(a[1],b[1],a[2],!j&&a[3]>13?'#f8bfb9':tint,k*1.13);
      face(b[1],a[2],b[2],!j&&b[3]>12?'#ffdfc8':tint,k*1.26);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const peaks = new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true}));
  scene.add(peaks);
  const dots=[],tints=[];
  for(let i=0;i<420;i++) {
    const x=random()*48-24,z=random()*36-18;
    dots.push(x,groundHeight(x,z)+.4+random()**2*4,z);
    tints.push(...new T.Color(['#ffd362','#ffc591','#acf5ff','#ffedaa'][i%4]).toArray());
  }
  const motes=new T.BufferGeometry();
  motes.setAttribute('position',new T.Float32BufferAttribute(dots,3));
  motes.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const sparks=new T.Points(motes, new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
    uniforms:{clock:{value:0},scale:{value:1}},
    vertexShader:`uniform float clock,scale; varying vec3 tint;
      void main(){
        float phase=position.x*6.+position.z*9.;
        vec3 p=position+.42*vec3(cos(phase+clock),sin(phase+clock*.86),cos(clock*.67-phase));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(145.*scale/max(1.,-v.z),2.,36.);
        gl_Position=projectionMatrix*v;
        tint=color*(.48+.46*sin(clock*2.3+phase));
      }`,
    fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,exp(-r*8.)+.67*(1.-smoothstep(.02,.12,r)));}`
  }));
  scene.add(sparks);
  const lightMap=document.createElement('canvas');lightMap.width=lightMap.height=128;
  const ctx=lightMap.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [t,a] of [[0,1],[.09,.65],[.28,.25],[.63,.07],[1,0]])gradient.addColorStop(t,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(lightMap);
  function bloom(color,s,x,y,z,parent=scene){
    const o=new T.Sprite(new T.SpriteMaterial({map:tex,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    o.raycast=()=>{};o.scale.set(s,s,1);o.position.set(x,y,z);parent.add(o);return o;
  }
  const altar=new T.Group();
  altar.position.set(0,groundHeight(0,0)+3.36,0);
  scene.add(altar);
  const orbits=[];
  for(let j=0;j<3;j++){
    const mesh=new T.Mesh(new T.TorusGeometry(1.37+.20*j,.023,6,80),
      new T.MeshBasicMaterial({color:['#fff5b7','#ffd583','#f7b4ec'][j]}));
    altar.add(mesh);orbits.push(mesh);
  }
  const heart=new T.Mesh(new T.OctahedronGeometry(.86),new T.MeshPhongMaterial({color:'#ffeaa8',emissive:'#e76551',flatShading:true,shininess:12}));
  heart.scale.set(.67,1.4,.67);altar.add(heart);
  const aura=bloom('#ffac5d',5.6,0,0,0,altar);
  const lights=locations.map(p=>{
    const tint=places.get(p.id).color, e=doorway(p);
    const glow=bloom(tint,2.45,e.x,groundHeight(e.x,e.z)+1.47,e.z);
    const gem=new T.Mesh(new T.OctahedronGeometry(.21),new T.MeshBasicMaterial({color:tint}));
    altar.add(gem);bloom(tint,1.65,0,0,0,gem);
    const a=new T.Vector3(p.x,groundHeight(p.x,p.z)+p.height-.6,p.z);
    const c=altar.position.clone(),b=c.clone().lerp(a,.5);b.y+=6;
    const curve=new T.QuadraticBezierCurve3(a,b,c);
    const cord=new T.Mesh(new T.TubeGeometry(curve,42,.024,5,false),
      new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.58,depthWrite:false}));
    const comet=bloom(tint,2,0,0,0);
    scene.add(cord);
    return {glow,gem,cord,comet,curve,id:p.id};
  });
  return {
    altar,
    dispose(){tex.dispose();},
    update(camera,time,night,won,px){
      sky.position.copy(camera.position);
      peaks.material.opacity=1-T.MathUtils.smoothstep(camera.position.y,26,46);
      peaks.visible=peaks.material.opacity>0;
      sky.material.uniforms.clock.value=time;
      sky.material.uniforms.night.value=night;
      sky.material.uniforms.narrow.value=T.MathUtils.smoothstep(1-camera.aspect,0,.42);
      sparks.material.uniforms.clock.value=time;
      sparks.material.uniforms.scale.value=px;
      altar.rotation.y=.48*time;
      heart.rotation.y=-time;
      heart.position.y=.17*Math.sin(time*1.65);
      aura.material.opacity=.77+.17*Math.cos(time*2);
      orbits.forEach((o,i)=>{o.rotation.set(time*.48+i*1.07,i*1.26+time*.2,0);});
      lights.forEach(({glow,gem,cord,comet,curve,id},i)=>{
        const angle=i*TAU/6;
        gem.position.set(Math.cos(angle)*2,.22*Math.sin(time*1.3+i),Math.sin(angle)*2);
        gem.visible=cord.visible=comet.visible=won.has(id);
        if(comet.visible)curve.getPoint((.26*time+i*.17)%1,comet.position);
        glow.material.opacity=.78+.16*Math.sin(3*time+i);
      });
    }
  };
}
