// Three small instruments. The island owns the audio graph and the player's progress.
export const titles = { observatory: 'Star Weaver', stage: 'Sun Rose Echo', glasshouse: 'First Bloom' };

const range = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
const pick = a => a[Math.floor(Math.random()*a.length)];
const star = 'M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9Z';
const svg = (content, h=232) => `<svg aria-hidden="true" viewBox="0 0 320 ${h}" class="st-scene">${content}</svg>`;
const gradient = (id, colors, radial=false) => {
  const tag = radial ? 'radialGradient' : 'linearGradient';
  return `<${tag} id="st-${id}" ${radial?'':'x2="0" y2="1"'}>${colors.map((color,i)=>
    `<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</${tag}>`;
};
function motes(n,h,fill='#fff6e4') {
  return `<g fill="${fill}">${range(n, i=>`<circle class="st-mote" cx="${Math.random()*320}" cy="${Math.random()*h}" r="${i%7===0?1.25:.25+Math.random()*.6}" style="animation-delay:-${Math.random()*6}s;opacity:${.28+Math.random()*.65}"/>`)}</g>`;
}
const light = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#st-glow)"/>`;
const point = ([x,y]) => `style="left:${x/3.2}%;top:${y/2.32}%"`;
const action = (text, cls) => `<button type="button" class="st-action ${cls}">${text}</button>`;

export function play(id,root,{win,tone,signal,reduced}) {
  root.innerHTML = `<div class="st-trial${reduced ? ' st-still':''}"><div class="st-instruction"></div>
    <div class="st-board"></div><div class="st-controls"></div>
    <div class="st-row"><div class="st-report" role="status" aria-live="polite" aria-atomic="true"></div><div class="st-actions"></div></div></div>`;
  const $ = sel => root.querySelector(sel);
  const board = $('.st-board'), controls = $('.st-controls'), actions = $('.st-actions');
  const report = str => { if (!signal.aborted) $('.st-report').textContent = str; };
  let over = false;
  const timers = new Set();
  signal.addEventListener('abort',()=>timers.forEach(clearTimeout),{once:true});
  function later(fn, ms) {
    const t = setTimeout(()=>{ timers.delete(t); if(!signal.aborted) fn(); },ms);
    timers.add(t);
  }
  function on(el,event,fn) {
    el.addEventListener(event,e=>{ if (!over) fn(e); }, {signal});
  }
  function reward(text,delay=750) {
    if (over) return;
    over = true;
    report(text);
    $('.st-trial').classList.add('st-win');
    later(win,reduced?300:delay);
  }
  function numberKeys(buttons) {
    on(document,'keydown',e=>{
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const b = buttons[Number(e.key)-1];
      if (b && root.isConnected) { e.preventDefault(); b.click(); }
    });
  }
  const options = {root, $, board, actions, controls, on, report, numberKeys, later, reward, tone, reduced};
  const [tip, build] = {
    observatory: ['Start at gold. Tap or drag between stars to trace each line once.', weave],
    stage: ['Watch the lights, then play the notes back in order.', echo],
    glasshouse: ['Turn the mirrors to guide sunlight into the flower bud.', bloom]
  }[id];
  $('.st-instruction').textContent = tip;
  build(options);
}

// Each trail defines an undirected graph. Use a small backtracking search to find
// a hint from the player's own route, including after a detour or a dead end.
function weave({board,$,actions,on,report,numberKeys,reward,tone}) {
  const [name,points,trail] = pick([
    ['Fox', [[103,86],[38,38],[217,86],[282,38],[263,145],[160,198],[57,145],[160,132]],
      [0,1,6,0,2,3,4,2,7,4,5,6,7,0]],
    ['Butterfly', [[68,128],[90,39],[34,69],[160,103],[113,192],[230,39],[286,69],[252,128],[207,192]],
      [0,2,1,3,0,4,3,5,6,7,8,3,7]],
    ['Crown', [[76,179],[99,118],[160,37],[221,118],[282,68],[244,179],[160,179],[38,68]],
      [0,7,1,2,3,4,5,3,6,1,0,6,5]]
  ]);
  const links = trail.slice(1).map((to,i)=>[trail[i],to]);
  const seen = new Set(), route = [0], history = [];
  const current = () => route[route.length-1];
  const other = (edge,i) => edge[0]===i?edge[1]:edge[1]===i?edge[0]:-1;
  const path = (a,b) => `M${points[a]} L${points[b]}`;
  board.classList.add('st-weave');
  board.innerHTML = svg(`
    <defs>${gradient('night',['#121333','#343364','#8c6590'])}${gradient('glow',['#ffe8c4','#ffc4cf00'],true)}</defs>
    <rect width="320" height="232" fill="url(#st-night)"/>
    <g fill="none" stroke="#b4b9ff" stroke-width=".45" opacity=".42">
      <circle cx="160" cy="116" r="108" stroke-dasharray=".8 4"/><circle cx="160" cy="116" r="103"/>
      <ellipse cx="160" cy="116" rx="192" ry="67" transform="rotate(-33 160 116)"/>
      <ellipse cx="160" cy="116" rx="166" ry="44" transform="rotate(31 160 116)"/>
    </g>
    ${motes(124,218)}
    <g class="st-comet"><path d="M-42 -17 L1 0" stroke="#ffded8" stroke-width=".7"/><circle r="1.8" fill="white"/></g>
    <path d="M0 178L18 186 32 182 94 213 138 204 175 222 233 198 253 202 320 173V232H0Z" fill="#25214c" opacity=".6"/>
    <path d="M0 191L54 213 76 211 120 224 192 230 262 205 320 194V232H0Z" fill="#171936"/>
    <g stroke="#e1ddff" stroke-width="1.5" stroke-dasharray="2 5" stroke-linecap="round" fill="none" opacity=".84">
      ${links.map(([a,b])=>`<path d="${path(a,b)}"/>`).join('')}
    </g><g class="st-thread"></g>
    ${points.map(([x,y])=>`${light(x,y,26)}<path d="${star}" transform="translate(${x} ${y})" fill="#fff"/>`).join('')}`)
    +points.map((p,i)=>`<button type="button" class="st-node" ${point(p)} aria-label="Star ${i+1}"><span>${i+1}</span></button>`).join('');
  const nodes = [...board.querySelectorAll('button')], thread = $('.st-thread');
  actions.innerHTML=action('Undo','st-undo')+action('Hint','st-hint');
  const undo = $('.st-undo');
  function update() {
    const moves=[];
    nodes.forEach((btn,i)=>{
      const here = current()===i;
      const next = links.some((e,j)=> !seen.has(j) && other(e,current())===i);
      if (next) moves.push(i+1);
      btn.classList.toggle('st-here',here);
      btn.classList.toggle('st-next',next);
      btn.classList.remove('st-suggest');
      btn.setAttribute('aria-label',`Star ${i+1}${here?', current':next?', available':''}`);
    });
    nodes[current()].setAttribute('aria-label', `Star ${current()+1}, current. ${moves.length?'Can reach '+moves.join(', '):'No paths left.'}`);
    undo.disabled=!history.length;
    if (seen.size===links.length) reward(`The ${name} shines!`);
    else if (!moves.length) report('Dead end. Try Undo.');
    else report(`${name} · ${seen.size} / ${links.length} lines`);
  }
  function connect(i) {
    if (current()===i) return;
    const j = links.findIndex((edge,j)=> !seen.has(j) && other(edge,current())===i);
    if (j===-1) { report('Pick a white star.'); return; }
    const d = path(current(),i);
    thread.insertAdjacentHTML('beforeend',`<g><path d="${d}" stroke="#ffe4b8" stroke-width="6" opacity=".22"/><path d="${d}" pathLength="1" class="st-stitch" stroke="#fff4c9" stroke-width="2"/></g>`);
    seen.add(j); history.push(j); route.push(i);
    tone([62,66,69,73,74,78,81][seen.size%7],.5);
    update();
  }
  function unpick() {
    if (!history.length) return;
    seen.delete(history.pop()); route.pop(); thread.lastElementChild.remove(); update();
  }
  function solve(start) {
    if (seen.size===links.length) return true;
    for (let j=0;j<links.length;j++) {
      const next = other(links[j],start);
      if (next<0 || seen.has(j)) continue;
      seen.add(j);
      const solvable = solve(next)!==false;
      seen.delete(j);
      if (solvable) return next;
    }
    return false;
  }
  on(undo,'click',unpick);
  on($('.st-hint'),'click',()=>{
    let next=solve(current());
    while (next===false && history.length) { unpick(); next=solve(current()); }
    nodes.forEach((b,i)=>b.classList.toggle('st-suggest',i===next));
    report(`Join ${current()+1} to ${next+1}.`);
  });
  nodes.forEach((el,i)=>on(el,'click',()=>connect(i)));
  numberKeys(nodes);
  let pen;
  on(board,'pointerdown',e=>{
    if (e.button!==0 || pen!=null) return;
    const i=nodes.indexOf(e.target.closest('button'));
    if (i<0) return;
    pen=e.pointerId;
    board.setPointerCapture(pen);
    connect(i);
  });
  on(board,'pointermove',e=>{
    if (pen!==e.pointerId) return;
    const r=board.getBoundingClientRect(), x=320*(e.clientX-r.left)/r.width, y=232*(e.clientY-r.top)/r.height;
    const i=points.findIndex(([a,b])=>Math.hypot(x-a,y-b)<22);
    if (i>=0 && nodes[i].classList.contains('st-next')) connect(i);
  });
  on(board,'lostpointercapture',()=>{pen=null;});
  update();
}

function echo({board,$,actions,controls,on,report,numberKeys,later,reward,tone}) {
  const colors=['#ffc08b','#ff96bb','#baa7ff','#80efe2'], pitches=[57,62,64,69];
  const sequence=[pick([0,1,2,3])];
  while(sequence.length<5) sequence.push(pick([0,1,2,3].filter(i=>i!==sequence[sequence.length-1])));
  board.classList.add('st-echo');
  board.innerHTML = svg(`
    <defs>${gradient('dusk',['#201835','#82365a','#ffaf78'])}${gradient('glow',['#fda357','#ff5b4a00'],true)}
    ${gradient('sea',['#873d59','#251939'])}${gradient('sun',['#fff2ad','#ffa878'])}</defs>
    <rect width="320" height="127" fill="url(#st-dusk)"/>${motes(67,108)}${light(160,79,107)}
    <g class="st-pulsar" stroke="currentColor" fill="none" transform="translate(160 80)">
      <g class="st-dial">${range(64,i=>`<path d="M0 -57V-${61+(Math.sin(i*2.9)+1)*5}" stroke-width="1.6" transform="rotate(${i*5.625})"/>`)}</g>
      <circle r="54" opacity=".8"/><circle r="51" stroke-dasharray="1 3"/>
      <g class="st-rose">${range(12,i=>`<ellipse rx="12" ry="31" cy="-15" transform="rotate(${i*30})" opacity=".55"/>`)}</g>
      <circle r="28" fill="url(#st-sun)" stroke="none"/><circle class="st-pulse" r="28" fill="currentColor" opacity="0"/>
      <path class="st-flare" d="${star}" fill="#ac4951" stroke="none" transform="scale(2)"/>
    </g>
    <path d="M0 74 Q24 81 40 103L61 96L96 113L140 125H207L253 96L260 102L320 65V129H0Z" fill="#63335a"/>
    <path d="M0 92L52 110L72 106L115 127H213L265 111L280 112L320 89V131H0Z" fill="#321f44"/>
    <rect y="126" width="320" height="54" fill="url(#st-sea)"/>
    <g stroke="currentColor" stroke-linecap="round">${range(22,i=>`<path class="st-glint" transform="translate(${160+Math.sin(i*2.22)*15} ${127+i*2.2})" d="M-${32-i} 0H${32-i}" opacity="${1-i*.04}" style="animation-delay:-${i/7}s"/>`)}</g>
  `,178)+`<div class="st-signal" aria-hidden="true"></div><div class="st-beats" aria-hidden="true"></div>`;
  controls.classList.add('st-instrument');
  controls.innerHTML=colors.map((color,i)=>`<button type="button" style="--pad:${color}" aria-label="Note ${i+1}"><span>${i+1}</span></button>`).join('');
  const pads=[...controls.children], beats=$('.st-beats'), signal=$('.st-signal');
  actions.innerHTML=action('Play phrase','st-listen');
  const play=$('.st-listen');
  let mode='wait', length=3, progress=0, voice=0, misses=0;
  function steps() {
    beats.innerHTML=sequence.slice(0,length).map((n,i)=>`<span style="--pad:${colors[n]}" class="${i<progress?'st-correct':''}">${i<progress || misses>1 ? n+1:''}</span>`).join('');
  }
  function sound(n) {
    const v=++voice;
    tone(pitches[n],.47);
    board.style.color=colors[n];
    signal.textContent=n+1;
    pads.forEach((p,i)=>p.classList.toggle('st-singing',i===n));
    board.classList.add('st-sounding');
    later(()=>{
      if (v!==voice) return;
      board.classList.remove('st-sounding');
      pads[n].classList.remove('st-singing'); signal.textContent='';
    },430);
  }
  function demo() {
    if (mode!=='wait' && mode!=='copy') return;
    mode='watch'; progress=0; steps();
    play.setAttribute('aria-disabled','true'); play.textContent='Watch';
    pads.forEach(p=>p.setAttribute('aria-disabled','true'));
    report(`Phrase ${length-2} of 3`);
    sequence.slice(0,length).forEach((n,i)=>later(()=>{
      sound(n);
      beats.children[i].classList.add('st-lit');
      report(`Watch · ${n+1}`);
      later(()=>beats.children[i]?.classList.remove('st-lit'),430);
    },250+i*670));
    later(()=>{
      mode='copy'; play.removeAttribute('aria-disabled'); play.textContent='Replay';
      pads.forEach(p=>p.removeAttribute('aria-disabled'));
      report('Your turn · '+length+' notes');
    },190+length*670);
  }
  function input(n) {
    if (mode==='wait') { sound(n); report('Ready? Play the phrase.'); return; }
    if (mode!=='copy') return;
    if (n!==sequence[progress]) {
      misses++;
      report(`Try ${sequence[progress]+1} next.`);
      pads[sequence[progress]].classList.add('st-suggest');
      steps();
      return;
    }
    pads[n].classList.remove('st-suggest');
    sound(n); progress++; steps();
    report(`${progress} / ${length} notes`);
    if (progress===length) {
      if (length===5) { reward('Echo complete!'); return; }
      mode='between'; play.setAttribute('aria-disabled','true');
      report('In tune! One more note…');
      later(()=>{ mode='wait'; length++; misses=0; demo(); },940);
    }
  }
  on(play,'click',()=>{ pads.forEach(p=>p.classList.remove('st-suggest')); demo(); });
  pads.forEach((p,i)=>on(p,'click',()=>input(i)));
  numberKeys(pads);
  report('Phrase 1 of 3'); steps();
}

// Each pair of mirrors occupies one column of the glasshouse. The light
// crosses from column to column only if it exits at the right height.
function bloom({board,$,actions,on,report,numberKeys,reward,tone}) {
  const rows=pick([[0,2,0,2],[1,0,2,1],[2,0,1,2],[0,1,2,0],[1,2,0,1],[2,1,0,2]]);
  const y=i=>51+65*i;
  const mirrors=Array.from({length:6},(_,i)=>{
    const col=Math.floor(i/2), row=rows[col+i%2];
    const correct=rows[col+1]>rows[col];
    return {x:80+80*col,y:y(row),back:i===0?!correct:Math.random()<.4?correct:!correct};
  });
  const sy=y(rows[0]), fy=y(rows[3]);
  board.classList.add('st-glass');
  board.innerHTML=svg(`
    <defs>${gradient('canopy',['#304e56','#193e42','#0b212c'])}
      ${gradient('glow',['#fff4a1','#ffee8700'],true)}
      ${gradient('leaf',['#92d398','#104d45'])}
      ${gradient('corolla',['#fff1c8','#ffa682','#d85b68'])}
      <g id="st-frond"><path d="M0 0 Q1 -31 -23 -53Q-6 -10 0 0" fill="url(#st-leaf)"/><path d="M0 0Q16 -29 7 -49Q-5 -32 0 0" fill="url(#st-leaf)"/></g>
    </defs>
    <rect width="320" height="232" fill="url(#st-canopy)"/>
    <g fill="none" stroke="#b3ecb4" opacity=".2">
      ${range(5,i=>`<path d="M${i*64} 204V72q32 -80 64 0V204"/>`)}
      <path d="M0 100H320M0 90H320M20 180V145a140 140 0 1 1 280 0V180"/>
    </g>
    ${range(18,i=>`<use href="#st-frond" transform="translate(${i*20} ${232+i%4*6}) rotate(${i%2*34})" opacity="${.2+i%5*.095}"/>`)}
    ${motes(85,222,'#fff09e')}
    <g transform="translate(24 ${sy})">${light(0,0,72)}<g class="st-dial" stroke="#fff4b6">
      ${range(20,i=>`<path d="M0 -14V-${i%2?18:22}" transform="rotate(${i*18})"/>`)}
    </g><circle r="11" fill="#fffbca"/></g>
    <g transform="translate(294 ${fy})">
      <path d="M-3 220C-33 95 21 71 0 1" fill="none" stroke="#6fbd7a" stroke-width="3"/>
      <use href="#st-frond" transform="translate(5 51) rotate(-42) scale(.7)"/>
      <use href="#st-frond" transform="translate(5 44) rotate(48) scale(.7)"/>
      <g class="st-bud">${light(0,0,33)}${range(8,i=>`<ellipse cy="-11" ry="13" rx="8" transform="rotate(${i*45})" fill="url(#st-corolla)"/>`)}</g>
      <circle r="6" fill="#ffdd75"/>
    </g>
    <g class="st-ray" fill="none" stroke="#fff6ae" stroke-linecap="round" stroke-linejoin="round">
      <path opacity=".14" stroke-width="13"/><path opacity=".3" stroke-width="7"/><path stroke-width="2.1"/>
      <path stroke="#fff" stroke-width="3.2" stroke-dasharray="3 15" class="st-flow"/>
    </g>`)+mirrors.map(({x,y},i)=>`<button type="button" class="st-mirror" ${point([x,y])}><span></span></button>`).join('');
  const buttons=[...board.querySelectorAll('button')];
  let wrong=-1;
  function trace() {
    let x=24,z=sy,dx=1,dz=0, path=`M24 ${sy}`, finish=false;
    const hits = new Set();
    wrong = -1;
    for (let i=0;i<16;i++) {
      const ray=mirrors.map((m,j)=>({j,dist:(m.x-x)*dx+(m.y-z)*dz,off:(m.x-x)*dz-(m.y-z)*dx}))
        .filter(p=>p.off===0 && p.dist>0).sort((a,b)=>a.dist-b.dist);
      if (!ray.length) {
        finish=dx>0 && z===fy;
        path+=`L${dx===0?x:dx>0?finish?294:320:0} ${dz===0?z:dz>0?232:0}`;
        break;
      }
      const j=ray[0].j, m=mirrors[j], sign=m.back?1:-1;
      hits.add(j);
      const col=Math.floor(j/2);
      if(wrong<0 && m.back!==(rows[col+1]>rows[col])) wrong=j;
      path+=`L${m.x} ${m.y}`; x=m.x; z=m.y;
      [dx,dz]=[dz*sign,dx*sign];
    }
    buttons.forEach((b,i)=>{
      b.classList.toggle('st-back',mirrors[i].back);
      b.classList.toggle('st-lit',hits.has(i));
      b.classList.remove('st-suggest');
      b.setAttribute('aria-label',`Mirror ${i+1}, ${mirrors[i].back?'descending':'ascending'}, ${hits.has(i)?'lit':'dark'}`);
    });
    board.querySelectorAll('.st-ray path').forEach(g=>g.setAttribute('d',path));
    if(finish) reward('The flower opens!',1150);
    else report(`${hits.size} / 6 mirrors lit`);
    return hits.size;
  }
  buttons.forEach((b,i)=>on(b,'click',()=>{
    mirrors[i].back=!mirrors[i].back;
    tone([57,62,64,66,69,71,74][trace()],.47);
  }));
  numberKeys(buttons);
  actions.innerHTML=action('Hint','st-hint');
  on($('.st-hint'),'click',()=>{
    if(wrong<0) return;
    buttons[wrong].classList.add('st-suggest');
    report(`Turn mirror ${wrong+1}.`);
  });
  trace();
}
