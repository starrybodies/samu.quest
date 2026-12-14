import { horizon } from './horizon.js';
import { createFlight } from './flight.js';
import * as T from '../assets/vendor/three.module.min.js';
import { buildLandmark, buildTraveler, buildBeacon } from './island-models.js';
import { locations, doorway, walkable, walkingRoute, groundHeight, addLandscape, beaconLocation } from './island-ground.js';

import { landing, tideStars } from './island-quest.js';
import { addIslandLife } from './island-life.js';

const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
export function createIsland({host,canvas,context,markers,starMarkers,foxButton,places,onNearby,onArrive,onStar,onLost,cue=()=>{},onFrame=()=>{},onWalk=()=>{}}) {
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,matchMedia('(pointer:coarse)').matches ? 1.45 : 1.6));
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Island walk. Use WASD or arrow keys to move, and Enter to visit a nearby landmark.');
  host.append(canvas);
  const scene=new T.Scene(); scene.background=new T.Color('#8998ac');scene.fog=new T.FogExp2('#ffbfa9',.013);
  const camera=new T.PerspectiveCamera(55,1,.12,450);
  const sky=new T.HemisphereLight(0xffedde,0xdbadff,1.76);scene.add(sky);
  const sun=new T.DirectionalLight(0xffcb9b,2.28);sun.position.set(23,32,-32);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:32,bottom:-32,near:1,far:98});
  sun.shadow.normalBias=.045;sun.shadow.bias=-.00028;scene.add(sun,sun.target);
  const rim=new T.DirectionalLight(0xabc7ff,1.38);rim.position.set(-18,21,18);scene.add(rim);
  const {land,waterMaterial,clearSight}=addLandscape(T,scene);
  const atmosphere=horizon(T,scene,places);
  const buildings=[],lamps=new Map(),anchors=new Map(),entries=new Map();
  const landingRing=new T.TorusGeometry(.89,.041,6,40);
  const lightOrb=new T.SphereGeometry(.16,12,8);
  for(const place of locations){
    const group=buildLandmark(T,place.id), y=groundHeight(place.x,place.z);
    group.position.set(place.x,y,place.z);group.rotation.y=place.turn;group.userData.place=place.id;scene.add(group);buildings.push(group);
    const e=doorway(place), floor=groundHeight(e.x,e.z);
    const color=places.get(place.id).color;
    const ring=new T.Mesh(landingRing,new T.MeshBasicMaterial({color,transparent:true,opacity:.65}));
    ring.rotation.x=Math.PI/2;ring.position.set(e.x,floor+.14,e.z);scene.add(ring);
    const orb=new T.Mesh(lightOrb,new T.MeshBasicMaterial({color}));orb.position.set(e.x,floor+1.47,e.z);scene.add(orb);
    const signal=new T.Mesh(new T.ConeGeometry(.82,3.9,16,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false}));
    signal.position.set(place.x,y+3.45,place.z);signal.visible=false;scene.add(signal);
    lamps.set(place.id,{ring,orb,signal,y:orb.position.y});
    anchors.set(place.id,new T.Vector3(place.x,y+place.height+.28,place.z));
    entries.set(place.id,e);
  }
  const lighthouse=buildBeacon(T), by=groundHeight(beaconLocation.x,beaconLocation.z);
  lighthouse.position.set(beaconLocation.x,by,beaconLocation.z);scene.add(lighthouse);
  const beam=new T.Group();beam.position.set(beaconLocation.x,by+3.56,beaconLocation.z);
  const beamCone=new T.Mesh(new T.ConeGeometry(1.8,10,20,1,true),new T.MeshBasicMaterial({color:'#ffdcc5',transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
  beamCone.rotation.z=Math.PI/2;beamCone.position.x=5;beam.add(beamCone);beam.visible=false;scene.add(beam);
  const avatar=buildTraveler(T);avatar.traverse(o=>o.castShadow=false);avatar.position.set(landing.x,0,landing.z);avatar.rotation.y=Math.PI;scene.add(avatar);
  const life=addIslandLife(T,scene,landing);
  let collected=new Set(),won=new Set(),twilight=0,flight=null;
  let stickX=0,stickY=0,jumpTime=0,boost=0,dustTime=0,energy=0;
  const cameraRay=new T.Raycaster(),sight=new T.Vector3();
  const occluders=[...buildings,atmosphere.altar,lighthouse];
  const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:'#ffefa8'}),34);
  dust.frustumCulled=false;scene.add(dust);
  const trace=Array.from({length:dust.count},()=>new T.Vector3()), node=new T.Object3D();
  const shadow=new T.Mesh(new T.CircleGeometry(.44,18),new T.MeshBasicMaterial({color:'#2b1b44',transparent:true,opacity:.38,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  const daylight=sun.color.clone(),evening=new T.Color('#beb4ff');
  const skyDay=sky.color.clone(),skyNight=new T.Color('#86a6ff');
  const foxShadow=shadow.clone();scene.add(foxShadow);
  const avatarHalo=new T.Mesh(new T.RingGeometry(.52,.545,32),new T.MeshBasicMaterial({color:'#ffefaf',side:T.DoubleSide}));
  avatarHalo.rotation.x=-Math.PI/2;scene.add(avatarHalo);
  const targetRing=new T.Mesh(new T.RingGeometry(.36,.45,28),new T.MeshBasicMaterial({color:'#f7b79e',side:T.DoubleSide}));
  targetRing.rotation.x=-Math.PI/2;targetRing.visible=false;scene.add(targetRing);
  let yaw=.188,zoom=1,pitch=.203,overview=false,blend=0,dist=10.7,width=1,height=1;
  const follow=new T.Vector3(),destination=new T.Vector3();
  let bearing=null,route=[],arriveAt=null,nearest=null,paused=false,disposed=false;
  let sampleCount=0,frameDuration=0;
  function adaptResolution(dt){
    if(dt<=0||paused||(reduced.matches&&!flight))return;
    frameDuration+=dt;
    if(++sampleCount<42)return;
    const ratio=renderer.getPixelRatio();
    // Idle scenes intentionally run at 30fps. Drop resolution only for sustained slow frames.
    if(frameDuration/sampleCount>.052&&ratio>.8)renderer.setPixelRatio(Math.max(.8,ratio*.84));
    frameDuration=0;sampleCount=0;
  }
  let frameID=0,last=0,time=0,stride=0,dirty=true,hasFrame=false;
  const keys=new Set(),projected=new T.Vector3(),ray=new T.Raycaster();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const events=new AbortController(),signal=events.signal;
  const addEvent=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal});
  const phase=()=>!document.hidden&&!paused&&!disposed;
  function cameraFor(dt=1){
    const aspect=width/height,portrait=aspect<.9;
    const k=reduced.matches?1:1-Math.exp(-6*dt);
    blend+=((overview?1:0)-blend)*k;
    dist+=((portrait?9.9:10.7)/zoom-dist)*k;
    const y=groundHeight(avatar.position.x,avatar.position.z);
    destination.set(avatar.position.x,y+.86,avatar.position.z);
    follow.lerp(destination,!hasFrame||reduced.matches?1:1-Math.exp(-10*dt));
    camera.fov=(portrait?70:55)-blend*(portrait?14:9);
    const range=dist*(1-blend)+blend*Math.max(42,(portrait?56:69)/Math.max(.23,aspect));
    // Match haze to the current pullback, even on a single reduced-motion frame.
    scene.fog.density=Math.min(.0125,.195/range);
    const a=pitch*(1-blend)+.832*blend;
    const tilt=(portrait?.296:.249)*(1-blend);
    const offsetY=.82*blend;
    const back=range*Math.cos(a+tilt), rise=range*Math.sin(a+tilt);
    const cx=follow.x*(1-blend), cz=follow.z*(1-blend),cy=follow.y*(1-blend)+3.2*blend+offsetY;
    camera.position.set(cx+Math.sin(yaw)*back,cy+rise,cz+Math.cos(yaw)*back);
    camera.rotation.set(-a,yaw,0,'YXZ');
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    // Keep the traveler visible when a wall, canopy or the orrery crosses the lens.
    sight.set(avatar.position.x,avatar.position.y+.95,avatar.position.z).sub(camera.position);
    cameraRay.far=sight.length()-.32;
    cameraRay.camera=camera;
    cameraRay.set(camera.position,sight.normalize());
    clearSight(cameraRay.ray,cameraRay.far,blend>.7);
    for(const o of occluders){
      const d=o.position.distanceTo(camera.position);
      o.visible=blend>.7||d>cameraRay.far+3.6 || (d>2.8 && !cameraRay.intersectObject(o,true).length);
    }
  }
  function positionMarkers(){
    const rects=[];
    function pin(marker,anchor,yOffset=0,kind='place'){
      projected.copy(anchor);projected.y+=yOffset;projected.project(camera);
      const x=Math.round((projected.x*.5+.5)*width);
      let y=Math.round((-projected.y*.5+.5)*height);
      const place=kind==='place',pad=place&&width>700?66:22;
      const hudTop=width<=760&&Math.abs(x-width/2)<135?145:height<550?82:102;
      const overlaps=()=>rects.some(r=>Math.abs(x-r[0])<pad+r[2]+4&&Math.abs(y-r[1])<42);
      if(kind==='star' && blend>.7 && overlaps())y-=45;
      const hide=projected.z < -1 || projected.z > 1 || x<pad-6 || y<(place?hudTop:hudTop-16)||x>width-pad+6||y>height-76||
        (kind!=='fox'||blend>.7) && overlaps();
      marker.style.visibility=hide?'hidden':'';
      if(hide)return;
      if(kind!=='fox')rects.push([x,y,pad]);
      marker.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
    }
    const pinPlaces=()=>{for(const [id,marker] of markers)pin(marker,anchors.get(id));};
    if(blend>.7)pinPlaces();
    for(const [id,marker] of starMarkers)if(!collected.has(id))pin(marker,life.stars.get(id).group.position,.37,'star');
    if(blend<=.7)pinPlaces();
    pin(foxButton,life.foxPosition,.86,'fox');
  }
  function resize(){
    const r=host.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();if(!flight)cameraFor();dirty=true;request();
  }
  function visitNearby(){
    let shortest=2.2,found=null;
    for(const [id,e] of entries){
      const d=Math.hypot(avatar.position.x-e.x,avatar.position.z-e.z);
      if(d<shortest){found=id;shortest=d;}
    }
    if(found!==nearest){nearest=found;onNearby(nearest);}
  }
  function placeAt(x,z,dx,dz,moving){
    avatar.position.x=x;avatar.position.z=z;
    if(moving)avatar.rotation.y=Math.atan2(dx,dz);
    const y=groundHeight(x,z)+(Math.hypot(x,z)<3.36?.27:.10);
    avatar.userData.walk?.(stride,moving && !reduced.matches, time, jumpTime>0);
    shadow.position.set(x,y+.018,z);
    avatar.position.y=y+1.54*Math.sin(Math.PI*jumpTime/.7)+(moving && !reduced.matches ? .07*Math.abs(Math.sin(stride)) : 0);
    avatar.rotation.z=moving && !reduced.matches ? .048*Math.sin(stride) : 0;
    avatarHalo.position.set(x,y+.025,z);
  }
  function clearTravel(){bearing=null;route=[];arriveAt=null;targetRing.visible=false;}
  function routeTo(to,id){
    const from={x:avatar.position.x,z:avatar.position.z};
    const path=walkingRoute(from,to);
    if(!path.length)return;
    const heading=Math.atan2(from.x-to.x,from.z-to.z);
    const turn=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));
    bearing=Math.abs(turn)>.72?yaw+turn:null;
    route=path;arriveAt=id;onWalk();if(overview)frame(false);targetRing.visible=true;targetRing.position.set(to.x,groundHeight(to.x,to.z)+.16,to.z);
    dirty=true;request();
  }
  function placeTraveler(id){
    clearTravel();
    const entry=entries.get(id);
    if(!entry)return;
    face(entry);placeAt(entry.x,entry.z,0,-1,false);visitNearby();dirty=true;request();
  }
  function travelTo(id){
    const e=entries.get(id);
    if(!e)return;
    if(reduced.matches || Math.hypot(avatar.position.x-e.x,avatar.position.z-e.z)<.65){
      placeTraveler(id);onArrive(id);return;
    }
    routeTo(e,id);
  }
  function travelToStar(id){
    const star=tideStars.find(item=>item.id===id);
    if(!star||collected.has(id))return;
    if(reduced.matches){
      clearTravel();placeAt(star.x,star.z,0,0,false);onStar(id);dirty=true;request();
    }else routeTo(star,null);
  }
  function face(e){
    const p=locations.find(p=>entries.get(p.id)===e);
    if(!p)return;
    yaw=p.turn;pitch=.203;avatar.rotation.y=yaw+Math.PI;
  }
  function jump(){
    if(paused||flight||jumpTime>0||reduced.matches)return;
    if(overview)frame(false);
    jumpTime=.7;boost=.34;cue('jump');dirty=true;request();
  }
  function steer(x,y){
    if(paused||flight)return;
    stickX=x;stickY=y;dirty=true;request();
  }
  function move(dt){
    jumpTime=Math.max(0,jumpTime-dt);
    boost=Math.max(0,boost-dt);
    let horizontal=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
    let vertical=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
    let x=avatar.position.x,z=avatar.position.z,dx=0,dz=0;
    horizontal+=stickX;vertical+=stickY;
    if(horizontal||vertical){
      if(overview)frame(false);
      if(!route.length&&!avatar.userData.walking)onWalk();
      clearTravel();
      const len=Math.max(1,Math.hypot(horizontal,vertical));horizontal/=len;vertical/=len;
      dx=horizontal*Math.cos(yaw)-vertical*Math.sin(yaw); dz=-horizontal*Math.sin(yaw)-vertical*Math.cos(yaw);
      const step=dt*(boost>0?12:keys.has("shift")?9.8:5.9);
      if(walkable(x+dx*step,z))x+=dx*step;
      if(walkable(x,z+dz*step))z+=dz*step;
    }else if(route.length){
      if(bearing!==null&&!reduced.matches&&!overview)yaw+=(bearing-yaw)*(1-Math.exp(-dt*4));
      const next=route[0],d=Math.hypot(next.x-x,next.z-z),step=Math.min(d,dt*(boost>0?13:9.6));
      if(d>.001){dx=(next.x-x)/d;dz=(next.z-z)/d;x+=dx*step;z+=dz*step;}
      if(d-step<.025)route.shift();
    }
    const moving=Math.hypot(avatar.position.x-x,avatar.position.z-z)>.0001;
    avatar.userData.walking=moving;
    if(moving)stride+=dt*11;
    dustTime+=dt;
    if(dustTime>.022){
      dustTime=0;const tail=trace.pop();
      tail.set(x+(Math.random()-.5)*.55,avatar.position.y+.45*Math.random(),z+(Math.random()-.5)*.55);trace.unshift(tail);
    }
    energy+=((moving||jumpTime?1:0)-energy)*dt*4;
    placeAt(x,z,dx,dz,moving);visitNearby();
    for(const star of tideStars)if(!collected.has(star.id)&&Math.hypot(x-star.x,z-star.z)<.88)onStar(star.id);
    if(!route.length&&targetRing.visible){
      const label=arriveAt;clearTravel();
      if(label){face(entries.get(label));onArrive(label);}
    }
    return moving;
  }
  function draw(now){
    frameID=0;
    if(disposed||document.hidden)return;
    const dt=Math.min(.65,Math.max(0,(now-(last||now))/1000));
    const active=keys.size||route.length||stickX||stickY||flight||jumpTime;
    if(flight){
      adaptResolution(dt);last=now;
      const current=flight;
      current.update(dt);
      if(current!==flight)return;
      time+=dt;
      life.update(time,dt,avatar.position,reduced.matches,yaw);
      atmosphere.update(camera,time,twilight,won,renderer.getPixelRatio());
      waterMaterial.uniforms.time.value=time;
      renderer.render(scene,camera);request();return;
    }
    if(!dirty&&!active&&!paused&&!reduced.matches&&now-last<32) { request(); return; }
    adaptResolution(dt);last=now;
    // Keep keyboard collision steps short on slower GPUs while preserving walking speed.
    const steps=Math.max(1,Math.ceil(dt/.05));
    let moving=false;
    for(let i=0;i<steps&&!paused;i++)moving=move(dt/steps)||moving;
    if(!paused&&!reduced.matches)time+=dt;
    const target=collected.size===tideStars.length?1:won.size*.068;
    twilight=reduced.matches?target:twilight+(target-twilight)*(1-Math.exp(-dt*2.2));
    sun.color.lerpColors(daylight,evening,twilight);sun.intensity=2.48-1.34*twilight;
    scene.fog.color.set('#ffc5bc').lerp(skyNight,twilight);
    sky.color.lerpColors(skyDay,skyNight,twilight);sky.intensity=1.91-.55*twilight;
    waterMaterial.uniforms.aurora.value=twilight;
    life.update(time,paused?0:dt,avatar.position,reduced.matches,yaw);
    foxShadow.position.copy(life.foxPosition);
    foxShadow.position.y=groundHeight(foxShadow.position.x,foxShadow.position.z)+.12;
    waterMaterial.uniforms.time.value=time;
    beam.rotation.y=reduced.matches?-.6:time*.55;
    for(const {orb,y} of lamps.values())orb.position.y=y+(reduced.matches?0:.095*Math.sin(time*1.45+y));
    cameraFor(hasFrame?dt:1);
    atmosphere.update(camera,time,twilight,won,renderer.getPixelRatio());
    dust.visible=!reduced.matches&&energy>.04;
    if(dust.visible){
      trace.forEach((v,i)=>{
        node.position.copy(v);node.position.y+=.025*i;
        node.scale.setScalar(.071*energy*(1-i/34));node.updateMatrix();dust.setMatrixAt(i,node.matrix);
      });
      dust.instanceMatrix.needsUpdate=true;
    }
    positionMarkers();renderer.render(scene,camera);dirty=false;hasFrame=true;
    if(phase()&&(!reduced.matches||active||moving||keys.size||route.length))request();
  }
  function request(){if(!frameID&&!disposed&&!document.hidden)frameID=requestAnimationFrame(draw);}
  function changeZoom(factor){
    if(overview&&factor>1)frame(false);
    else if(!overview&&zoom*factor<.57)frame(true);
    else zoom=limit(zoom*factor,.57,1.68);
    dirty=true;request();
  }
  function frame(value=!overview){
    overview=value;
    if(overview){yaw=.12;zoom=1;}else pitch=.203;
    onFrame(overview);dirty=true;request();
  }
  function setLights(ids) {won=new Set(ids);dirty=true;request();}
  function startFlight(options){
    if(flight)return;
    setPaused(false);clearTravel();
    for(const mesh of occluders)mesh.visible=true;
    avatar.visible=avatarHalo.visible=shadow.visible=foxShadow.visible=dust.visible=false;
    clearSight(cameraRay.ray,0,true);life.showFox(false);
    scene.fog.density=.010;
    flight=createFlight(T,scene,camera,canvas,options);last=0;request();
  }
  function stopFlight(){
    if(!flight)return;
    flight.dispose();flight=null;
    avatar.visible=avatarHalo.visible=shadow.visible=foxShadow.visible=true;
    life.showFox(true);last=0;dirty=true;request();
  }
  function setCollected(value,discovery){
    collected=new Set(value);life.setCollected(collected,discovery);dirty=true;request();
  }
  function setVisited(visited){
    for(const [id,objects] of lamps){
      objects.signal.visible=visited.has(id);objects.ring.material.opacity=visited.has(id)?1:.65;
      objects.orb.scale.setScalar(visited.has(id)?1.72:1);
    }
    const lit=visited.size===locations.length;beam.visible=lit;
    lighthouse.userData.lamp.material.emissiveIntensity=lit?2.8:.24;
    dirty=true;request();
  }
  function setPaused(value){
    paused=value;keys.clear();stickX=stickY=0;pointer=null;if(value){clearTravel();}last=0;dirty=true;request();
  }
  function pick(x,y){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),camera);
    const availableStars=[...life.stars.values()].map(star=>star.group).filter(group=>group.visible);
    const hit=ray.intersectObjects([...buildings.filter(o=>o.visible),...availableStars,land],true)[0];
    if(!hit)return;
    let group=hit.object;
    while(group&&!group.userData.place&&!group.userData.star)group=group.parent;
    if(group?.userData.star)travelToStar(group.userData.star);
    else if(group?.userData.place)travelTo(group.userData.place);
    else if(walkable(hit.point.x,hit.point.z))routeTo({x:hit.point.x,z:hit.point.z},null);
  }
  let pointer=null;
  addEvent(canvas,'pointerdown',e=>{
    if(paused||flight||pointer||e.button!==0)return;
    canvas.focus({preventScroll:true});pointer={id:e.pointerId,x:e.clientX,y:e.clientY,previous:e.clientX,prevY:e.clientY,drag:false};canvas.setPointerCapture(e.pointerId);
  });
  addEvent(canvas,'pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7)pointer.drag=true;
    if(pointer.drag){bearing=null;yaw-=(e.clientX-pointer.previous)*.007;pitch=limit(pitch+(e.clientY-pointer.prevY)*.004,.03,.96);dirty=true;request();}
    pointer.previous=e.clientX;pointer.prevY=e.clientY;
  });
  addEvent(canvas,'pointerup',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const tap=!pointer.drag;pointer=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(!paused&&tap)pick(e.clientX,e.clientY);
  });
  addEvent(canvas,'pointercancel',()=>{pointer=null;});
  addEvent(canvas,'wheel',e=>{if(!paused&&!flight){e.preventDefault();changeZoom(Math.exp(-limit(e.deltaY,-170,170)*.0018));}},{passive:false});
  const movementKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
  addEvent(window,'keydown',e=>{
    const focus=document.activeElement;
    if(paused||flight||e.ctrlKey||e.altKey||e.metaKey||host.closest('[inert]'))return;
    const key=e.key.toLowerCase();
    if(key===' '&&(focus===canvas||focus===document.body)){e.preventDefault();if(!e.repeat)jump();}
    else if(key==='shift')keys.add('shift');
    else if(key==='m'&&!e.repeat)frame();
    else if(movementKeys.has(key)){e.preventDefault();if(focus!==canvas)canvas.focus({preventScroll:true});keys.add(key);dirty=true;request();}
    else if((key==='e'||(key==='enter'&&(focus===canvas||focus===document.body)))&&nearest&&!e.repeat){e.preventDefault();onArrive(nearest);}
  });
  addEvent(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  addEvent(canvas,'blur',()=>keys.clear());
  addEvent(window,'blur',()=>{keys.clear();pointer=null;});
  addEvent(document,'visibilitychange',()=>{keys.clear();last=0;if(!document.hidden){dirty=true;request();}});
  addEvent(canvas,'webglcontextlost',e=>{e.preventDefault();if(!disposed)onLost();});
  addEvent(reduced,'change',()=>{dirty=true;request();});
  const observer=new ResizeObserver(resize);observer.observe(host);
  function dispose(){
    disposed=true;stopFlight();atmosphere.dispose();cancelAnimationFrame(frameID);events.abort();observer.disconnect();
    const geometries=new Set(),materials=new Set();
    scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();canvas.remove();
  }
  placeAt(avatar.position.x,avatar.position.z,0,0,false);resize();
  cancelAnimationFrame(frameID);frameID=0;
  try{draw(performance.now());}catch(error){dispose();throw error;}
  return {frame,steer,jump,startFlight,stopFlight,setLights,travelTo,travelToStar,placeTraveler,greet(){life.greet();dirty=true;request();},setVisited,setCollected,setPaused,zoom:changeZoom,focus:()=>canvas.focus({preventScroll:true}),dispose};
}
