import { createPaintedIsland } from './island-painted.js';
import { tideStars } from './island-quest.js';
import { createSound } from './sound.js';
import * as sky from './trials-sky.js';
import * as earth from './trials-earth.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const icon = name => '<svg class="icon '+name+'" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const world=$('#world'), host=$('#scene-host'), layer=$('#map-labels'), dialog=$('#panel');
const foxButton=$('#pet-fox'), nearby=$('#nearby'), notice=$('#notice'), mission=$('#mission');
const audio=createSound(), games={...earth.titles,...sky.titles};
const places=new Map(),markers=new Map(),starMarkers=new Map();
for(const section of $$('.place-section')){
  const id=section.dataset.place;
  const name=section.querySelector('h2').textContent;
  const color=section.dataset.color;
  const glyph=$('[data-go="'+id+'"] svg').outerHTML;
  places.set(id,{name,color,glyph,section,records:[...section.querySelectorAll('article')]});
}
const prefix='samu-quest.island.';
function read(key,def) {
  try{return JSON.parse(localStorage.getItem(prefix+key+'.v1'))??def;}catch{return def;}
}
function write(key,value){
  try{localStorage.setItem(prefix+key+'.v1',JSON.stringify(value));}catch{}
}
function restore(key,ids){
  const value=read(key,[]);
  return new Set(Array.isArray(value)?value.filter(id=>ids.includes(id)):[]);
}
const visited=restore('places',[...places.keys()]);
const won=restore('lights',[...places.keys()]);
const stars=restore('stars',tideStars.map(s=>s.id));
let best=Number(read('flight',0)), scene, current, near, messageTimer, round, flying=false, ending=false;
let activeMode, interacted=false, firstFocus, sound=false, soundChosen=false;
const firstRun=!won.size;
const guided = () => [...places.keys()].find(id=>!won.has(id));
const three = () => activeMode==='3d';
const freeFlight = () => three()&&(stars.size>0||won.size===6);

function toast(text='',ms=3200){
  clearTimeout(messageTimer);
  notice.textContent=text;
  if(text)messageTimer=setTimeout(()=>toast(),ms);
}
function walk(){
  mission.hidden=true;
  if(!near)toast();
}
function refresh(discovery){
  $('#lights').textContent=won.size+' / 6';
  $('#stars').textContent=stars.size+' / 3';
  $('#progress').setAttribute('aria-label',won.size+' of 6 lights, '+stars.size+' of 3 tide stars. Open journal');
  $('#wings').hidden=!freeFlight();
  for(const [id,m] of markers) {
    m.classList.toggle('lit',won.has(id));
    m.classList.toggle('visited',visited.has(id));
    m.setAttribute('aria-label',places.get(id).name+(won.has(id)?', light restored':', play '+games[id]));
  }
  for(const [id,m] of starMarkers)m.hidden=stars.has(id);
  scene?.setCollected(stars,discovery);
  scene?.setVisited(visited);
  scene?.setLights?.(won);
  audio.level(won.size);
}
function collect(id){
  if(stars.has(id))return;
  stars.add(id);write('stars',[...stars]);refresh(id);walk();
  if(!dialog.open)scene?.focus();
  audio.cue('star');
  toast(stars.size===3?'The northern lights are awake!':stars.size===1&&three()?'Sky Flight unlocked · Tap the feather to fly':tideStars.find(s=>s.id===id).name+' found · '+stars.size+' / 3',4600);
}
function find(id){
  if(dialog.open)close();
  walk();scene.focus();scene.travelToStar(id);
}
function travel(id){
  walk();scene.focus();scene.travelTo(id);
}
function nearbyChanged(id){
  near=id;nearby.hidden=!id;
  if(id){
    mission.hidden=true;
    nearby.textContent='Enter '+places.get(id).name;
  }
}
function pin(parent,label,html){
  const b=document.createElement('button');
  b.type='button';b.setAttribute('aria-label',label);b.innerHTML=html;
  parent.append(b);return b;
}
for(const [id,p] of places){
  const b=pin(layer,p.name,p.glyph+'<span>'+p.name+'</span>'+icon('check'));
  b.className='place-marker';b.dataset.marker=id;b.style.setProperty('--tint',p.color);
  b.onclick=()=>travel(id);markers.set(id,b);
}
for(const s of tideStars){
  const b=pin(layer,'Find the '+s.name,icon('star'));
  b.className='star-marker';b.dataset.star=s.id;b.title=s.name;
  b.onclick=()=>find(s.id);starMarkers.set(s.id,b);
}
nearby.onclick=()=>near&&openPlace(near);
let heart;
foxButton.onclick=()=>{
  scene.greet();audio.cue('fox');clearTimeout(heart);foxButton.classList.add('happy');
  heart=setTimeout(()=>foxButton.classList.remove('happy'),1250);
  const id=guided();
  toast(id?'The fox has a hunch. Try the '+places.get(id).name+'.':'The fox wags its tail.');
  if(id){
    const marker=markers.get(id);marker.classList.add('hint');
    setTimeout(()=>marker.classList.remove('hint'),3350);
  }
};

function clearRound(){round?.abort();round=null;}
function hash(value){
  history.replaceState(null,'',location.pathname+location.search+(value?'#'+value:''));
}
function close(){
  clearRound();
  if(dialog.open)dialog.close();
  if(location.hash.startsWith('#place-')||location.hash==='#island-directory')hash('');
  current=null;
  scene?.setPaused(false);
  if(firstFocus?.isConnected && firstFocus.getClientRects().length && getComputedStyle(firstFocus).visibility!=='hidden')
    firstFocus.focus({preventScroll:true});
  else scene?.focus();
  firstFocus=null;
}
$('#close').onclick=close;
dialog.oncancel=e=>{e.preventDefault();close();};
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
});
function panel(kicker,title,markup,color='#ffdf9e'){
  clearRound();toast();
  if(!dialog.open)firstFocus=document.activeElement;
  scene?.setPaused(true);
  dialog.style.setProperty('--tint',color);
  $('#eyebrow').innerHTML=kicker;
  $('#title').textContent=title;
  $('#contents').innerHTML=markup;
  if(!dialog.open)dialog.showModal();
  $('#close').focus({preventScroll:true});
  $('#scroll').scrollTop=0;
}
function button(label,action,name='go',style='primary'){
  return '<button class="'+style+'" data-action="'+action+'">'+label+' '+icon(name)+'</button>';
}
function tabs(id,playing){
  const projectCount=places.get(id).records.length;
  return '<div class="tabs"><button data-action="play" aria-pressed="'+playing+'">'+icon('play')+' Challenge</button>'+
    '<button data-action="collection" aria-pressed="'+!playing+'">'+icon('journal')+' Projects · '+projectCount+'</button></div>';
}
function collection(id){
  const p=places.get(id);
  panel(p.glyph+' '+p.section.querySelector('.quest-kicker').textContent,p.name,
    tabs(id,false)+'<p class="intro"></p><div class="shelf"></div>',p.color);
  $('.intro').textContent=p.section.querySelector('.place-intro').textContent;
  for(const item of p.records){
    const card=item.cloneNode(true);
    if(item.dataset.art){
      const img=new Image();img.alt='';img.loading='lazy';img.src=item.dataset.art;
      img.onerror=()=>img.remove();card.prepend(img);
    }
    card.querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer';});
    $('.shelf').append(card);
  }
}
const endings={
  observatory:'A new constellation rises over the copper dome.',
  'field-station':'The kelp forest sways in the current again.',
  stage:'Your melody joins the island’s song.',
  library:'The lost symbols return to the manuscript.',
  workshop:'A ribbon of light runs from the workshop to the heart of the island.',
  glasshouse:'The first flower opens to the sun.'
};
function reward(id,fresh){
  const p=places.get(id), left=guided(),complete=won.size===6;
  panel(p.glyph+' '+p.name, fresh?'Light restored':'Light rekindled',
    '<div class="reward"><div class="prize">'+icon('gem')+'</div><p>'+endings[id]+'</p><div class="constellation">'+
    [...places.keys()].map(k=>'<i class="'+(won.has(k)?'filled':'')+'" style="--hue:'+places.get(k).color+'">'+icon('gem')+'</i>').join('')+
    '</div><p>'+won.size+' of 6 lights</p></div><div class="stack">'+
    (complete?button('See the six lights','finale','star'):button('Go to the '+places.get(left).name,'next'))+
    button('Explore '+p.records[0].querySelector('h3').textContent+' & more','collection','journal','soft')+
    '<button data-action="play" class="plain">Play again</button></div>',p.color);
}
function play(id){
  const p=places.get(id);
  panel(p.glyph+' '+p.name,games[id],tabs(id,true)+'<div id="trial"></div>',p.color);
  round=new AbortController();
  const signal=round.signal;
  const module=sky.titles[id]?sky:earth;
  module.play(id,$('#trial'),{tone:audio.tone,reduced:reduced.matches,signal,win:()=>{
    if(signal.aborted)return;
    const fresh=!won.has(id);
    won.add(id);write('lights',[...won]);refresh();audio.cue('win');
    reward(id,fresh);
  }});
}
function openPlace(id,showWork=won.has(id)){
  if(!places.has(id))return;
  walk();current=id;
  visited.add(id);write('places',[...visited]);refresh();
  hash('place-'+id);
  audio.cue('arrive');
  if(showWork)collection(id);else play(id);
}
function jumpTo(id,work=false){
  if(dialog.open)close();
  if(three())scene.frame(false);
  scene.placeTraveler(id);openPlace(id,work);
}
function journal(e){
  e?.preventDefault();
  let rows='';
  for(const [id,p] of places){
    rows+='<button class="entry" data-place="'+id+'" style="--hue:'+p.color+'">'+p.glyph+
      '<span>'+p.name+'<small>'+games[id]+(visited.has(id)?' · Visited':'')+'</small></span>'+
      icon(won.has(id)?'check':'go')+'</button>';
  }
  panel(icon('journal')+' SAMU Quest','Island journal',
    '<p class="intro">'+(won.size===6?'All six lights shine. Replay a challenge or return to the sky.':'Restore the six lights to hear the island’s song. Choose a place to jump there.')+'</p>'+
    '<div class="entries">'+rows+'</div>'+
    (won.size===6?button('Replay the finale','finale','star'):'')+
    '<div class="chapter">Tide stars · '+stars.size+' / 3</div>'+
    '<p class="intro">'+(stars.size===3?'The northern lights are awake.':'Find all three to wake the northern lights.')+'</p>'+
    '<div class="starlist">'+tideStars.map(s=>'<button data-find="'+s.id+'" '+(stars.has(s.id)?'disabled':'')+'>'+icon('star')+s.name.replace(' star','')+' '+icon(stars.has(s.id)?'check':'go')+'</button>').join('')+'</div>'+
    (three()?'<div class="stack">'+button(freeFlight()?'Sky Flight · Best '+best+'/18':'Sky Flight · Find one star','fly','wing','soft')+'</div>':'')+
    '<div class="bottom"><button data-action="help">How to play</button><a href="/projects/">Project index ↗</a></div>');
}
function help(){
  panel(icon('compass')+' Field notes','How to play',
    '<div class="instructions"><p><b>Explore with your fox</b>'+
    (three()?'Tap the ground to walk or a landmark to play. Drag to look around. Move with the stick or WASD, hold Shift to run and press Space to jump. Use the map to see the whole island.':'Tap a trail to walk, drag the painting to pan or use the arrow keys to follow a path. Tap a landmark to play.')+
    '</p><p><b>Restore six lights</b>Each challenge adds an instrument to the score. Switch sound on to listen. Visit all six places to light the lighthouse.</p>'+
    '<p><b>Look for gold stars</b>'+(three()?'The first unlocks Sky Flight. ':'')+'Collect three to bring the northern lights to the island.</p>'+
    '<p><b>Travel instantly</b>Open the journal to jump to any challenge. Each place has a Projects tab with work by SAMU.</p></div>'+
    button('Open journal','journal','journal'));
}

function flightInfo(){
  const unlocked=freeFlight();
  panel(icon('wing')+' Bonus game','Sky Flight',
    '<div class="flight-card">'+icon('wing')+'</div><p class="intro">'+
    (unlocked?'Follow the gold trail through 18 rings in 48 seconds. Drag or use WASD or the arrow keys to steer. Release to hold your line. The ring turns blue when you’re lined up.':'Find your first tide star to unlock the wings of the island.')+
    '</p><div class="stack">'+(unlocked?button('Take flight','launch','wing'):button('Find the Harbour star','harbour','star'))+'</div>');
}
function land(){
  scene?.stopFlight?.();flying=false;world.classList.remove('flying');
  $('#flight-stats').hidden=$('#land').hidden=true;
  scene?.focus();
}
function launch(){
  if(!freeFlight())return;
  close();walk();flying=true;world.classList.add('flying');
  $('#flight-stats').hidden=$('#land').hidden=false;
  const progress=(hits,total,time)=>{
    $('#flight-stats span').textContent=hits+' / '+total+' rings';
    $('#flight-stats span:last-child').textContent=time+'s';
  };
  progress(0,18,48);
  scene.focus();audio.cue('dash');
  scene.startFlight({tone:audio.tone,cue:audio.cue,progress,finish:(hits,total)=>{
    land();
    const record=hits>best;
    best=Math.max(hits,best);write('flight',best);
    audio.cue('win');
    panel(icon('wing')+' Sky Flight',hits+' of '+total+' rings',
      '<div class="reward"><div class="prize">'+icon('wing')+'</div><p>'+(record?'New personal best!':'Best flight · '+best+' / '+total)+'</p></div>'+
      '<div class="stack">'+button('Fly again','launch','wing')+button('Back to the island','close','compass','soft')+'</div>');
  }});
}
$('#land').onclick=land;
$('#wings').onclick=flightInfo;

let stopShow;
function finale(){
  close();walk();audio.cue('finale');ending=true;
  const overlay=$('#celebrate'),canvas=$('#celebrate canvas'),ctx=canvas.getContext('2d');
  world.inert=true;world.classList.add('cinema');scene.frame(true);
  overlay.hidden=false;$('#return').focus({preventScroll:true});
  const start=performance.now();
  let raf;
  function paint(now){
    const w=innerWidth,h=innerHeight;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.clearRect(0,0,w,h);
    const t=(now-start)*.001;
    for(let j=0;j<6;j++){
      const phase=j*2.4,age=(t+j*.84)%5;
      const x=w*(.5+.33*Math.sin(phase)),y=h*(.29+.13*Math.cos(phase));
      ctx.fillStyle=[...places.values()][j].color;
      for(let i=0;i<85;i++){
        const a=i*2.4, d=(1-Math.exp(-age*1.3))*(.45+(i%17)/26)*Math.min(w,h)*.27;
        ctx.globalAlpha=Math.max(0,1-age/3);
        ctx.beginPath();ctx.arc(x+d*Math.sin(a),y+d*Math.cos(a)+age*age*21,1+i%3*.6,0,Math.PI*2);ctx.fill();
      }
    }
    if(!reduced.matches)raf=requestAnimationFrame(paint);
  }
  paint(start);
  stopShow=()=>{
    cancelAnimationFrame(raf);ending=false;overlay.hidden=true;world.inert=false;
    world.classList.remove('cinema');scene.frame(false);scene.focus();stopShow=null;
  };
  $('#return').onclick=stopShow;
}
$('#contents').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(!soundChosen&&b.classList.contains('st-listen'))$('#panel [data-audio]').click();
  if(b.dataset.place)return jumpTo(b.dataset.place);
  if(b.dataset.find)return find(b.dataset.find);
  const action={play:()=>play(current),collection:()=>collection(current),next:()=>{
    const id=guided();close();if(id)travel(id);
  },journal,close,help,fly:flightInfo,harbour:()=>find('harbour'),launch,finale}[b.dataset.action];
  if(action&&b.getAttribute('aria-pressed')!=='true')action();
};
$('#journal').onclick=journal;
$('.skip').onclick=journal;
$('#progress').onclick=journal;
$('#help').onclick=help;
$('#view').onclick=()=>{mission.hidden=true;scene.frame();scene.focus();};
$('#in').onclick=()=>scene.zoom(1.21);
$('#out').onclick=()=>scene.zoom(1/1.21);
$('#jump').onclick=()=>{scene.jump?.();scene.focus();};
for(const b of $$('[data-audio]')){
  b.onclick=async()=>{
    soundChosen=true;const enable=!sound;sound=await audio.enable(enable);
    for(const btn of $$('[data-audio]')){
      btn.setAttribute('aria-pressed',String(sound));btn.title=sound?'Mute sound':'Turn sound on';
    }
    if(sound)audio.cue('star');
    else if(enable)toast('Sound is unavailable on this device.');
  };
}
const stick=$('#stick');
let pointer=null;
function steer(e){
  if(e.pointerId!==pointer)return;
  const r=stick.getBoundingClientRect();
  const dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2,len=Math.hypot(dx,dy);
  const scale=Math.max(r.width*.31,len);
  stick.firstElementChild.style.transform='translate('+dx/scale*28+'px,'+dy/scale*28+'px)';
  scene.steer?.(dx/scale,-dy/scale);
}
stick.onpointerdown=e=>{
  if(pointer!==null)return;
  stick.setPointerCapture(e.pointerId);pointer=e.pointerId;steer(e);
};
stick.onpointermove=steer;
stick.onlostpointercapture=stick.onpointercancel=()=>{
  pointer=null;stick.firstElementChild.style.transform='';scene?.steer?.(0,0);
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(ending)stopShow();
    else if(flying)land();
  }
});
function followHash(){
  if(flying)land();if(ending)stopShow();
  const id=location.hash.startsWith('#place-')?location.hash.slice(7):'';
  if(places.has(id))jumpTo(id,true);
  else if(location.hash==='#island-directory')journal();
}
window.addEventListener('hashchange',followHash);
function onFrame(value){
  $('#view').setAttribute('aria-pressed',String(value));
  $('#view').title=value?'Follow traveler':'Island view';
  $('#view').setAttribute('aria-label',$('#view').title);
  $('#view').innerHTML=icon(value?'compass':'map');
}
const options={host,markers,starMarkers,foxButton,places,onStar:collect,onNearby:nearbyChanged,
  onArrive:id=>openPlace(id),onWalk:walk,cue:audio.cue,onFrame,onLost:()=>{
    if(flying)land();
    usePainting();toast('The illustrated island is ready. Your lights are safe.');
  }};
function activate(next,mode){
  scene?.dispose();scene=next;activeMode=mode;world.dataset.mode=mode;
  onFrame(false);nearbyChanged(null);refresh();
  if(current)scene.placeTraveler(current);
  scene.setPaused(dialog.open);
  if(!three())$('.keys').textContent='Choose a trail · Drag to pan';
  else $('.keys').innerHTML='<span><kbd>WASD</kbd> Move</span><span><kbd>Space</kbd> Jump</span><span>Drag to orbit</span>';
}
function usePainting(){activate(createPaintedIsland(options),'map');}
async function enable3D(){
  const canvas=document.createElement('canvas');
  let context;
  function release(){canvas.remove();context?.getExtension('WEBGL_lose_context')?.loseContext();}
  try{
    const attrs={alpha:false,antialias:true,powerPreference:'high-performance'};
    context=canvas.getContext('webgl2',attrs)||canvas.getContext('webgl',attrs);
    if(!context)return;
    const {createIsland}=await import('./island-scene.js');
    const enter=()=>{
      $('#switch-3d').hidden=true;
      try{activate(createIsland({...options,canvas,context}),'3d');}
      catch(e){console.warn('Using illustrated island',e);release();}
    };
    if(!interacted||dialog.open)enter();
    else {
      $('#switch-3d').hidden=false;
      $('#switch-3d').onclick=enter;
    }
  }catch(e){release();}
}
$('#directory-source').hidden=true;
for(const id of ['#map-labels','#progress','#hud'])$(id).hidden=false;
mission.hidden=!firstRun;
usePainting();
followHash();
for(const event of ['pointerdown','keydown'])world.addEventListener(event,e=>{
  if(e.target.closest('#scene-host,#map-labels,#hud')||event==='keydown')interacted=true;
},{capture:true});
enable3D();
