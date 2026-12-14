// The same flight line and intervals on every run make the course learnable.
// Distances are measured in the tangent frame of the wind. Gates drift with
// that frame, so turns in the route never count as steering errors.
const course = [
  [0,0], [2.5,0], [2.5,1.9], [0,2.25], [-2.8,.6], [-2.3,-1.8],
  [1,-1.9], [3,1.3], [0,2], [-3,-1.75], [.6,-2.15], [3,1.9],
  [-1.9,1.85], [-3,-1.7], [2.7,-1.8], [2.9,1.95], [-2.9,1.3], [0,0]
];
const duration = 48, radius = 1.85, interval = 2.55;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Folded enamel feathers. The two halves of each vane catch different light.
function makeBird(T) {
  const bird = new T.Group(), wings = [], tips = [];
  const warm = '#fff7de', yellow = '#ffcb68', orange = '#fc844b', cool = '#abd9ff',
    pearl = '#faffff', indigo = '#5853bb', blue = '#578eed', ice = '#88fff9';
  const material = new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide, fog:false });
  function batch(parent, sign, build) {
    const pos = [], colors = [], color = new T.Color();
    function tri(a,b,c,x,y=x,z=x) {
      for(const p of [a,b,c]) pos.push(sign*p[0], p[1], p[2]);
      for(const tint of [x,y,z]) colors.push(...color.set(tint).toArray());
    }
    function feather(base,end,width,hue,shadow,tip) {
      const [x,y,z] = base, dx=end[0]-x, dy=end[1]-y, dz=end[2]-z;
      const m = width / Math.hypot(dx,dz);
      const ridge = [x+.52*dx,y+.52*dy+width*.65,z+.52*dz];
      const l = [x+.42*dx-dz*m,y+.42*dy,z+.42*dz+dx*m];
      const r = [x+.42*dx+dz*m,y+.42*dy,z+.42*dz-dx*m];
      tri(base,l,ridge,shadow,hue,pearl); tri(l,end,ridge,hue,tip,pearl);
      tri(base,ridge,r,shadow,hue,shadow); tri(ridge,end,r,hue,tip,shadow);
    }
    build(tri,feather);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    parent.add(new T.Mesh(geometry,material));
  }
  for(const side of [-1,1]) {
    const wing = new T.Group(), tip = new T.Object3D();
    wing.position.set(.1*side,0,-.05);
    bird.add(wing); wings.push(wing);
    tip.position.set(side*1.61,.28,.35);
    wing.add(tip); tips.push(tip);
    batch(wing, side, (tri,feather) => {
      const wrist=[.77,.19,-.42], elbow=[.55,.115,.22];
      tri([0,.045,-.2], wrist, elbow, warm, pearl, cool);
      tri([0,.045,-.2], elbow, [0,-.02,.39], yellow, pearl, orange);
      for(let i=0;i<9;i++) {
        const x = i/8;
        const start = [.70*(1-x), .125*(1-x), -.33+.50*x];
        const end = [1.61-1.48*x, .28-.37*x, .35+.55*Math.sin(x*2.55)];
        feather(start, end, .138-.048*x, i%3 ? warm : yellow, i%3 ? cool : orange, i%3 ? pearl : yellow);
      }
      feather([.62,.17,-.35], [1.65,.315,.22], .13, pearl, yellow, warm);
      feather([.68,.21,-.35], [1.46,.30,.26], .079, yellow, orange, pearl);
      for(let i=0;i<5;i++){
        feather([.67-.145*i,.195-.024*i,-.32+.048*i],
          [1.23-.24*i,.216-.047*i,.39+.044*i],.115,ice,blue,pearl);
      }
      feather([-.02,.1,-.2], wrist, .15, warm, orange, yellow);
      feather([-.06,.11,-.22], [.59,.226,-.28], .09, pearl, yellow, warm);
    });
    batch(bird,side,(tri,feather)=>{
      feather([0,0,.07],[.42,-.08,1.25],.105,ice,indigo,pearl);
      feather([0,.024,.08],[.21,-.12,1.52],.099,warm,orange,yellow);
      const a=[0,.10,-.87], b=[.105,.11,-.5], c=[0,.21,-.49], d=[0,.11,-.30];
      tri(a,b,c,orange,yellow,pearl); tri(d,c,b,warm,pearl,cool);
      tri([0,-.02,-.43],a,b,orange,yellow,warm);
      const spine=[0,.185,-.1], shoulder=[.2,.04,-.12], tail=[0,0,.81];
      tri(spine,shoulder,b,warm,orange,cool); tri(spine,b,c,warm,pearl,warm);
      tri(spine,shoulder,tail,yellow,orange,pearl);
      tri([0,-.14,0],shoulder,tail,blue,orange,pearl);
      feather([0,.19,-.27],[.12,.145,.4],.065,ice,blue,warm);
      feather([0,.173,-.49],[.12,.24,-.30],.04,pearl,yellow,warm);
    });
  }
  return {bird,wings,tips};
}

function gateMaterial(T) {
  return new T.ShaderMaterial({
    uniforms: {t:{value:0}, aligned:{value:0}, hit:{value:0}, alpha:{value:0}},
    transparent:true, depthWrite:false, side:T.DoubleSide,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=(uv-.5)*3.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float t, aligned, hit, alpha;
      void main(){
        float r=length(p), a=atan(p.y,p.x), d=abs(r-1.);
        float aa=max(.002,fwidth(r));
        float rim=1.-smoothstep(.020,.023+aa,d);
        float glow=exp(-d*12.);
        float track=1.-smoothstep(.004,.007+aa,abs(r-1.091));
        float marks=1.-smoothstep(.004,.007+aa,abs(r-.911));
        marks*=smoothstep(-.6,.2,cos(a*36.+t*2.));
        float ray=1.-smoothstep(.48,.53,abs(sin(a*2.)));
        float notch=abs(sin(a*4.))*2.+abs(r-1.09)*5.;
        float diamond=1.-smoothstep(.52,.56+aa*7.,notch);
        float inner=1.-smoothstep(.21,.26+aa*7.,notch);
        vec2 u=sqrt(abs(p));
        float star=1.-smoothstep(.44,.47+aa,u.x+u.y);
        float shape=max(star,max(rim,max(.83*marks,max(diamond,track*(.39+.57*ray)))));
        vec3 base=mix(vec3(1.,.39,.11),vec3(.01,.85,.87),aligned);
        vec3 col=mix(base*.08, base, clamp(2.1*glow+star+marks+track+diamond,0.,1.));
        col=mix(col,vec3(1.,.99,.87),max(rim,max(star,inner)));
        col+=base*(glow*.32+hit);
        float fill=.15*(1.-smoothstep(.0,1.1,r));
        gl_FragColor=vec4(col,alpha*min(1.,shape+.58*glow+fill));
        #include <colorspace_fragment>
      }`
  });
}

export function createFlight(T, scene, camera, canvas, {tone,cue,progress,finish}) {
  const events = new AbortController(), opts = {signal:events.signal};
  const keys = new Set();
  const steer = new T.Vector2(), pos = new T.Vector2(), vel = new T.Vector2();
  const right = new T.Vector3(), up = new T.Vector3(0,1,0), forward = new T.Vector3();
  const origin = new T.Vector3(), target = new T.Vector3();
  const group = new T.Group(), air = new T.Group();
  const {bird,wings,tips} = makeBird(T);
  group.add(air); air.add(bird); scene.add(group);
  const oldFov = camera.fov, oldZoom = camera.zoom;
  camera.zoom=1;
  const path = new T.CatmullRomCurve3([
    [4,11,29], [-4,13,11], [-6,14,-6], [-1,13,-20], [16,11,-24],
    [28,10,-12], [26,11,1], [13,13,8], [-4,13,5], [-19,12,-3],
    [-29,10,3], [-27,10,16], [-13,10,23], [5,13,19], [19,12,8],
    [20,12,-8], [8,14,-18], [-10,14,-15], [-19,12,-2], [-12,13,10],
    [4,13,8], [13,12,-6]
  ].map(p=>new T.Vector3(...p)));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed = path.getLength()/duration;
  const gateSize=radius*3;
  const plane = new T.PlaneGeometry(gateSize,gateSize);
  const gates = course.map(([x,y],i)=>{
    const mesh = new T.Mesh(plane,gateMaterial(T));
    mesh.visible=false;mesh.renderOrder=course.length-i+10;air.add(mesh);
    return {x,y,time:3+i*interval,mesh,hit:false,resolved:false};
  });

  // This line runs from the gate back towards the bird's steering plane,
  // providing a depth cue even when the horizon is hidden.
  const guide = new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:'#fff2c2',fog:false,transparent:true,depthWrite:false}), 9);
  const mark = new T.Object3D();
  guide.frustumCulled=false;air.add(guide);

  // Neon contrails use a small rolling buffer of wingtip locations.
  const sampleCount = 28;
  const tipsNow = [new T.Vector3(),new T.Vector3()];
  const streamMat = new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false});
  const streamers = tips.map(()=>{
    const geom = new T.BufferGeometry(), index=[];
    const points=new T.BufferAttribute(new Float32Array(6*sampleCount),3);
    const color=[];
    for(let j=0;j<sampleCount;j++){
      const f=j/(sampleCount-1), k=j*2;
      for(let h=0;h<2;h++)color.push(1,.85-.6*f,.59+f*.41,(1-f)**1.8);
      if(j)index.push(k-2,k-1,k,k,k-1,k+1);
    }
    geom.setAttribute('position',points);geom.setIndex(index);
    geom.setAttribute('color',new T.Float32BufferAttribute(color,4));
    const ribbon=new T.Mesh(geom,streamMat);
    ribbon.frustumCulled=false;air.add(ribbon);
    return {points,history:[]};
  });
  const sparksGeo=new T.BufferGeometry(), sparkCount=84;
  const sparksPos=new T.BufferAttribute(new Float32Array(3*sparkCount),3);
  const sparkColor=[];
  for(let k=0;k<sparkCount;k++)sparkColor.push(1,.7+(k%4)*.1,k%2?.42:1);
  sparksGeo.setAttribute('position',sparksPos);
  sparksGeo.setAttribute('color',new T.Float32BufferAttribute(sparkColor,3));
  const sparks=new T.Points(sparksGeo,new T.PointsMaterial({
    vertexColors:true,size:.068,depthWrite:false,fog:false,transparent:true}));
  sparks.frustumCulled=false;sparks.visible=false;air.add(sparks);

  let time=0, hits=0, done=false, disposed=false, flash=null, pointer=null;
  let lastProgress='', bank=0, pitch=0, sampleTime=-1;
  const controls = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
  function release() {
    if(pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    pointer=null;
  }
  window.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase();
    if(e.metaKey || e.ctrlKey || e.altKey || !controls.has(key))return;
    e.preventDefault();keys.add(key);
  },opts);
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),opts);
  function reset(){release();keys.clear();}
  window.addEventListener('blur',reset,opts);
  document.addEventListener('visibilitychange',reset,opts);
  canvas.addEventListener('pointerdown',e=>{
    if(pointer || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    const bounds=canvas.getBoundingClientRect();
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,
      unit:Math.min(bounds.width*.067,bounds.height*.074)};
  },opts);
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer?.id)return;
    steer.x+= (e.clientX-pointer.x)/pointer.unit;
    steer.y-= (e.clientY-pointer.y)/pointer.unit;
    pointer.x=e.clientX;pointer.y=e.clientY;
    bound();
  },opts);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(type,e=>{if(pointer?.id===e.pointerId) release();},opts);
  function bound(){
    steer.x=clamp(steer.x,-3.45,3.45);
    steer.y=clamp(steer.y,-2.62,2.62);
  }

  function step(dt){
    const old=time;
    time=time+dt>=duration-1e-8 ? duration : time+dt;
    const dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
    const dy=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
    steer.x+=dx*dt*6.6;steer.y+=dy*dt*5.65;
    bound();
    vel.copy(steer).sub(pos).multiplyScalar(13);
    pos.lerp(steer,1-Math.exp(-13*dt));
    bank+=(clamp(-vel.x*.086,-.83,.83)-bank)*(1-Math.exp(-8*dt));
    pitch+=(clamp(vel.y*.052,-.41,.41)-pitch)*(1-Math.exp(-9*dt));
    for(const g of gates) {
      if(old>=g.time || g.time>time || g.resolved)continue;
      g.resolved=true;
      g.hit=Math.hypot(pos.x-g.x,pos.y-g.y)<=radius;
      if(g.hit){
        hits++; flash=g;
        tone([74,78,81,85,86,90][(hits-1)%6],.7);
        if(hits%3===0)cue('dash');
      }else tone(52,.27);
    }
  }
  function update(dt=0) {
    if(done || disposed)return;
    // Keep control response and collision timing consistent on slower phones.
    for(let left=clamp(dt,0,1);left>0;left-=1/60)step(Math.min(1/60,left));
    const t=time/duration;
    path.getPointAt(t,origin);
    // A broad secant eases the camera through sharp bends in the track.
    path.getPointAt(Math.min(1,t+.028),forward);
    forward.sub(path.getPointAt(Math.max(0,t-.028),target));
    forward.y=0;forward.normalize();
    right.crossVectors(forward,up);
    air.position.copy(origin);
    air.rotation.y=Math.atan2(-forward.x,-forward.z);
    const since=flash?time-flash.time:10;
    const boost=reduced?0:Math.max(0,1-since/1.05)**2;
    const aspect=Math.max(.26,camera.aspect);
    camera.fov=Math.max(clamp(64/aspect**.47,52,77),
      Math.atan(4.69/(13*aspect))*360/Math.PI)+boost*3;
    const d=Math.max(4.82,4.69/aspect)/Math.tan(camera.fov*Math.PI/360);
    const height=1.32+d*(.156+.034*(origin.y-10));
    camera.position.copy(origin).addScaledVector(forward,-d).addScaledVector(right,pos.x*.21);
    camera.position.y+=height+pos.y*.19;
    target.copy(origin).addScaledVector(right,pos.x*.21);
    target.y+=1.12+pos.y*.19;
    camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();

    const beat= Math.sin(time*5.6+.6*Math.sin(time*3));
    const flute=reduced ? .12 : .12+.19*beat+.30*boost;
    bird.position.set(pos.x,pos.y,0);
    bird.rotation.set(pitch,bank*.19,bank);
    wings[0].rotation.z=-flute; wings[1].rotation.z=flute;
    bird.updateMatrix();
    for(let i=0;i<2;i++){
      const {points,history}=streamers[i];
      wings[i].updateMatrix();
      const p=tipsNow[i].copy(tips[i].position).applyMatrix4(wings[i].matrix).applyMatrix4(bird.matrix);
      if(time-sampleTime>=.016){
        const sample=history.length===sampleCount?history.pop():{p:new T.Vector3()};
        sample.p.copy(p);sample.when=time;history.unshift(sample);
      }
      for(let j=0;j<sampleCount;j++){
        const sample=history[j]||history[history.length-1], q=j?sample.p:p;
        const age=Math.min(.49,time-sample.when);
        const width=(1-Math.max(age/.49,j/sampleCount))*(.036+boost*.073);
        const z=q.z+age*speed;
        points.setXYZ(j*2,q.x-width,q.y-width*.55,z);
        points.setXYZ(j*2+1,q.x+width,q.y+width*.55,z);
      }
      points.needsUpdate=true;
    }
    if(time-sampleTime>=.016)sampleTime=time;

    const next=gates.find(g=>!g.resolved);
    guide.visible=!!next && next.time-time>.2;
    if(guide.visible){
      const ahead=next.time-time;
      guide.material.opacity=clamp((ahead-.2)*2,0,.95);
      for(let i=0;i<guide.count;i++) {
        const f=i/guide.count;
        mark.position.set(next.x,next.y,-(.11+.81*f)*speed*ahead);
        mark.scale.setScalar((.067+.036*(1-f))*(reduced ? 1 : .9+.23*Math.cos(time*6-i)));
        mark.rotation.y=time+i;
        mark.updateMatrix();
        guide.setMatrixAt(i,mark.matrix);
      }
      guide.instanceMatrix.needsUpdate=true;
    }
    for(const g of gates){
      const ahead=g.time-time;
      const mesh=g.mesh, u=mesh.material.uniforms;
      mesh.visible=ahead<5.3 && ahead>-.46;
      if(!mesh.visible)continue;
      const close= Math.hypot(g.x-pos.x,g.y-pos.y)<=radius;
      mesh.position.set(g.x,g.y,-ahead*speed);
      const grow=g.hit?1+Math.max(0,-ahead)*1.8:1;
      mesh.scale.setScalar(grow);
      u.aligned.value=g.hit || (next===g && close) ? 1 : 0;
      u.hit.value=g.hit?1:0;
      u.alpha.value=clamp((5.3-ahead)*.6,0,1)*clamp(1+ahead/.46,0,1);
      u.t.value=time;
    }
    sparks.visible=!reduced && since<.84;
    if(sparks.visible){
      for(let i=0;i<sparkCount;i++){
        const a=i*2.39996+since*.6, r=.18+since*(1.7+(i%11)*.32);
        sparksPos.setXYZ(i,flash.x+Math.cos(a)*r,flash.y+Math.sin(a)*r,
          since*speed*(.32+(i%13)*.064));
      }
      sparksPos.needsUpdate=true;sparks.material.opacity=1-since/.84;
    }
    const left=Math.max(0,Math.ceil(duration-time-1e-8)), status=hits+'/'+left;
    if(lastProgress!==status){lastProgress=status;progress(hits,gates.length,left);}
    if(time>=duration){done=true;reset();finish(hits,gates.length);}
  }
  function dispose(){
    if(disposed)return;
    disposed=true;events.abort();reset();
    camera.fov=oldFov;camera.zoom=oldZoom;camera.updateProjectionMatrix();
    const assets=new Set();
    group.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.geometry)assets.add(o.geometry);
      if(o.material)assets.add(o.material);
    });
    scene.remove(group);
    for(const asset of assets)asset.dispose();
  }
  return {update,dispose};
}
