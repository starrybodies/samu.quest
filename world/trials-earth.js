// Three small encounters for SAMU Quest. No time limit, all controls are buttons.
export const titles = { 'field-station':'Kelp Keepers', workshop:'Live Wire', library:'The Memory Deck' };

const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
function shuffle(items){
  for(let i=items.length-1; i>0; --i) {
    const j=Math.floor(Math.random()*(i+1));
    [items[j],items[i]]=[items[i],items[j]];
  }
  return items;
}
const svg=(view, body)=>`<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body}</svg>`;
export function play(id, root, {win,tone,signal,reduced}){
  const [intro,cols,run]={
    'field-station':['Feed the otter six spiny urchins to help the kelp grow. Leave the sea stars.',5,reef],
    workshop:['Turn the tiles to carry sunlight through all nine wires to the lantern.',3,circuit],
    library:['Turn over two cards at a time. Find all four pairs of sigils.',4,memory],
  }[id];
  const timers=new Set();
  let won=false;
  function wait(ms,fn) {
    const t=setTimeout(()=>{timers.delete(t);if(!signal.aborted) fn();},ms);
    timers.add(t);
  }
  signal.addEventListener('abort',()=>timers.forEach(clearTimeout),{once:true});
  root.innerHTML=`<div class="earth-game${reduced?' eg-still':''}"><p class="eg-guide">${intro}</p><div class="eg-${id}"></div><div class="eg-report"><div class="eg-info" role="status" aria-atomic="true"></div></div></div>`;
  const board=root.querySelector('.eg-'+id);
  const tell=(msg)=>root.querySelector('.eg-info').textContent=msg;
  function hint(fn) {
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='eg-hint';
    btn.textContent='Hint';
    btn.addEventListener('click',()=>{if(!won)fn();},{signal});
    root.querySelector('.eg-report').append(btn);
  }
  const hit=run(board,{tone,tell,wait,reduced,hint,finish:(ms)=>{
    won=true;
    board.classList.add('eg-done');
    wait(reduced?280:ms,win);
  }});
  const controls=[...board.querySelectorAll('button')];
  controls.forEach((b,i)=>{
    b.addEventListener('click',()=>{if(!won && !b.hasAttribute('aria-disabled')) hit(i);},{signal});
    b.addEventListener('keydown',e=>{
      const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
      if(!d)return;
      e.preventDefault();
      controls[(i+d+controls.length)%controls.length].focus();
    },{signal});
  });
}

// Read a continuous current from the west port. Each tile has exactly two leads.
// Direction numbers run clockwise: north, east, south, west.
function circuit(board,{tell,tone,finish,hint}) {
  const path=shuffle([
    [0,1,2,5,4,3,6,7,8], [0,3,6,7,4,1,2,5,8],
    [0,1,4,3,6,7,8,5,2], [0,3,6,7,8,5,4,1,2]
  ])[0];
  if(Math.random()<.5) path.forEach((v,i)=>path[i]=v%3+6-3*Math.floor(v/3));
  const from=path[0], to=path[8];
  const delta=[-3,1,3,-1];
  const tiles=Array.from({length:9},(_,i)=>{
    const at=path.indexOf(i);
    const a=at===0?3:delta.indexOf(path[at-1]-i);
    const b=at===8?1:delta.indexOf(path[at+1]-i);
    const straight=Math.abs(a-b)===2;
    const rotation=straight?a:(a+1)%4===b?a:b;
    // Scramble at least five tiles, leaving room for the first spark.
    return {straight,solution:rotation,turn:rotation+Math.floor(Math.random()*(straight?2:4))};
  });
  for(const i of shuffle([1,2,3,4,5,6,7,8]).slice(0,5)) {
    const index=path[i], tile=tiles[index];
    const enter=delta.indexOf(path[i-1]-index);
    if(ports(tile).includes(enter))tile.turn+=2-(tile.straight?1:0);
  }
  function ports(t){return [t.turn%4,(t.turn+(t.straight?2:1))%4];}
  const box='0 0 80 80';
  const sun=svg(box,`<circle cx="33" cy="40" r="11" fill="currentColor"/>${repeat(12,i=>`<path transform="rotate(${i*30} 33 40)" d="M33 15v6"/>`)}<path d="M59 40H80"/>`);
  const lantern=svg(box,`<path d="M0 40h26M28 54l-3-25h30l-3 25ZM21 29l19-13 19 13M26 60h28M35 18a6 6 0 1 1 10 0"/><path fill="currentColor" d="M40 34l4 8-4 8-4-8z"/>`);
  board.innerHTML=`<span class="eg-sun" style="top:${(Math.floor(from/3)+.5)*100/3}%">${sun}</span><span class="eg-lamp" style="top:${(Math.floor(to/3)+.5)*100/3}%">${lantern}</span>`+
    tiles.map((tile,i)=>{
      const wire=tile.straight?'M40 0V80':'M40 0V22Q40 40 58 40H80';
      return `<button type="button">${svg(box,`
      <path d="M7 17V7H17M63 7H73V17M7 63V73H17M63 73H73V63" stroke="currentColor" opacity=".33" stroke-width="1.3" fill="none"/>
      <g class="eg-coil"><path stroke="#070d1d" stroke-width="13" d="${wire}"/><path stroke="currentColor" stroke-width="7" d="${wire}"/>
      <path class="eg-pulse" stroke-width="2.6" d="${wire}"/>
      <path stroke="currentColor" stroke-width="3" d="M31 4H49${tile.straight?'M31 76H49':'M76 31V49'}"/>
      </g><circle cx="40" cy="40" r="11" fill="#132239" stroke="currentColor" stroke-width="2"/>
      <path fill="currentColor" d="M40 33l6 7-6 7-6-7z"/>`)}</button>`;
    }).join('');
  const buttons=[...board.querySelectorAll('button')];
  const compass=['up','right','down','left'];
  hint(()=>{
    for(const i of path){
      const tile=tiles[i];
      const cycle=tile.straight?2:4;
      const count=(tile.solution-tile.turn%cycle+cycle)%cycle;
      if(count){
        buttons[i].classList.add('eg-next');
        buttons[i].focus({preventScroll:true});
        tell('Turn the marked tile '+['','once','twice','three times'][count]+'.');
        break;
      }
    }
  });
  function check(){
    const live=new Set();
    let enter=3,i=from,connected=false;
    while(tiles[i]&&!live.has(i)){
      const edges=ports(tiles[i]);
      if(!edges.includes(enter))break;
      live.add(i);
      const exit=edges.find(p=>p!==enter);
      buttons[i].querySelector('.eg-pulse').style.animationDirection=edges[0]===enter?'normal':'reverse';
      if(i===to && exit===1){connected=true;break;}
      if((exit===3 && i%3===0)||(exit===1 && i%3===2))break;
      i+=delta[exit];enter=(exit+2)%4;
    }
    tiles.forEach((t,k)=>{
      const b=buttons[k];
      b.classList.remove('eg-next');
      b.querySelector('.eg-coil').style.transform='rotate('+90*t.turn+'deg)';
      b.classList.toggle('eg-live',live.has(k));
      b.setAttribute('aria-label',`Row ${1+Math.floor(k/3)}, column ${k%3+1}. ${ports(t).map(p=>compass[p]).join(' and ')}. ${live.has(k)?'Lit. ':''}Rotate`);
    });
    if(connected && live.size===9){tell('The lantern is glowing.');finish(760);}
    else if(connected)tell(`Short path! Include ${9-live.size} more tiles.`);
    else if(live.size===9)tell('Aim the last wire at the lantern.');
    else tell(`${live.size} / 9 lit${live.size?'':' · Begin at the sun'}`);
    return live.size;
  }
  check();
  return i=>{tiles[i].turn++;tone(48+check()*3,.25);};
}

// Illustrated cartomancy deck. Hidden glyphs stay out of accessible names.
const sigils=[
  ['Moon','#a5caff','<path d="M46 29a18 18 0 1 0 12 31A19 19 0 0 1 46 29Z" fill="currentColor"/><path d="M52 33l2 8 6 2-6 2-2 8-2-8-6-2 6-2Z"/>'],
  ['Moth','#ffc08c','<path d="M40 40Q13 17 17 39Q17 48 26 48Q20 71 39 55M40 40Q67 17 63 39Q63 48 54 48Q60 71 41 55M27 48l13-4 13 4M40 39q0-10-7-12M40 39q0-10 7-12"/><ellipse cx="40" cy="47" rx="3" ry="11" fill="currentColor"/><circle cx="26" cy="39" r="3"/><circle cx="54" cy="39" r="3"/>'],
  ['Eye','#94edd9','<path d="M15 47q25-29 50 0-25 28-50 0ZM40 26v-7M32 28l-4-5M48 28l4-5M40 67v6M32 65l-4 5M48 65l4 5"/><circle cx="40" cy="47" r="10"/><circle cx="40" cy="47" r="5" fill="currentColor"/><circle cx="42" cy="45" r="1" stroke="#182334"/>'],
  ['Sun','#ffda75','<circle cx="40" cy="46" r="11" fill="currentColor"/>'+repeat(16,i=>`<path transform="rotate(${i*22.5} 40 46)" d="M40 31V${i%2?24:19}"/>`)],
  ['Key','#efa8ff','<g transform="rotate(37 40 46)"><circle cx="40" cy="32" r="10"/><circle cx="40" cy="32" r="4"/><path stroke-width="4" d="M40 43v27h9v-4m-9-8h8"/></g>'],
  ['Rose','#ff9fb2',repeat(7,i=>`<ellipse transform="rotate(${i*360/7} 40 46)" cx="40" cy="35" rx="6.2" ry="13"/>`)+'<circle cx="40" cy="46" r="7" fill="currentColor"/>']
];
function memory(board,{tell,tone,wait,finish}){
  const four=shuffle([...sigils]).slice(0,4);
  const deck=shuffle([...four,...four]);
  const border='<path opacity=".75" d="M7 19Q18 19 18 7H62Q62 19 73 19V91Q62 91 62 103H18Q18 91 7 91Z" stroke-width="1"/>';
  const back=svg('0 0 80 110',`<g fill="none" stroke="currentColor">${border}
    <circle cx="40" cy="55" r="24"/><circle cx="40" cy="55" r="21"/>
    ${repeat(10,i=>`<ellipse transform="rotate(${i*18} 40 55)" cx="40" cy="55" rx="6" ry="19"/>`)}
    <path d="M40 10V30M40 80V100M29 21H51M29 89H51M10 55H70"/>
    <path fill="currentColor" d="M40 14l4 7-4 7-4-7ZM40 82l4 7-4 7-4-7Z"/></g>`);
  board.innerHTML=deck.map(([name,hue,design],i)=>`<button aria-label="Turn card ${i+1}" type="button">
    <span class="eg-card"><span>${back}</span><span style="--hue:${hue}">${svg('0 0 80 110',`<g stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">${border}${design}</g><text x="40" y="90" font-family="serif" font-size="15" fill="currentColor" text-anchor="middle">${name}</text>`)}
    </span></span></button>`).join('');
  const cards=[...board.querySelectorAll('button')];
  let first=null,miss=null,pairs=0,turns=0;
  function report(){tell(`${pairs} / 4 pairs · ${turns} ${turns===1?'turn':'turns'}`);}
  report();
  function conceal(){
    for(const i of miss){
      cards[i].classList.remove('eg-facing');
      cards[i].setAttribute('aria-label','Turn card '+(i+1));
    }
    miss=null;
  }
  return i=>{
    if(i===first)return;
    if(miss)conceal();
    const label=deck[i][0];
    cards[i].classList.add('eg-facing');
    cards[i].setAttribute('aria-label',label);
    tone([62,66,69,73][four.indexOf(deck[i])],.4);
    if(first===null){first=i;tell(label+' · Find its twin');return;}
    turns++;
    if(deck[first]===deck[i]){
      [first,i].forEach(k=>{
        cards[k].setAttribute('aria-disabled','true');
        cards[k].setAttribute('aria-label',label+' matched');
      });
      pairs++;wait(145,()=>tone(74,.55));
    }else{
      const pair=miss=[first,i];
      wait(1100,()=>{if(miss===pair)conceal();});
    }
    first=null;report();
    if(pairs===4)finish(850);
  };
}

// A tide pool in three layers. The otter dives to each meal and the forest
// returns one frond at a time. Players can pick as fast or slowly as they like.
function reef(board,{tell,tone,wait,reduced,finish}){
  const kelp=repeat(12,i=>{
    const h=[167,117,150,92,123,89,120,168,84,130,163,180][i];
    const x=i*29+4;
    return `<g transform="translate(${x} 229) scale(${i%2?1:-1} ${h/150})">
      <g class="eg-stalk" style="--delay:-${i*.41}s">
        <path d="M0 0Q-20-47 0-80T0-149" stroke="#99d985" stroke-width="2.3" fill="none"/>
        ${repeat(8,j=>`<path fill="${['#56ce99','#87d577','#55ccbc','#b6e780'][(i+j)%4]}" transform="translate(${Math.sin(j*.75-3.2)*10} ${-20-16*j}) scale(${j%2?1:-1} 1)" d="M0 0Q-3-13 11-21T19-38Q35-15 0 0Z"/>`)}
      </g></g>`;
  });
  const fish=repeat(8,i=>`<g transform="translate(${i*43} ${58+21*Math.sin(i*5)}) scale(${.53+.28*Math.cos(i*3)})"><path fill="#b8ffff" d="M-17-7L-6-1Q9-12 22 0Q9 12-6 1L-17 7Z"/><circle cx="15" cy="-1" r="1.8" fill="#134462"/></g>`);
  const pool=svg('0 0 320 260',`<defs>
    <linearGradient id="eg-water" x2=".2" y2="1"><stop stop-color="#66dfc9"/><stop offset=".4" stop-color="#1c849d"/><stop offset="1" stop-color="#202143"/></linearGradient>
    <linearGradient id="eg-ray" x2="0" y2="1"><stop stop-color="#efffca" stop-opacity=".36"/><stop offset="1" stop-color="#89f1e7" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="320" height="260" fill="url(#eg-water)"/>
    <g fill="url(#eg-ray)" class="eg-rays"><path d="M68 0L-65 170H25L116 0ZM145 0L53 211H119L159 0ZM182 0L112 235H214L203 0ZM220 0L234 177H281L234 0ZM245 0L328 0L380 150H309Z"/></g>
    <path d="M0 0H320V9Q291 4 263 11T204 8T146 8T96 13T47 9T0 13Z" fill="#e0ffe5" opacity=".58"/>
    <path d="M0 27Q25 21 52 26T111 21M183 19Q201 16 240 23T319 21" stroke="#fff" stroke-opacity=".4" fill="none"/>
    <path d="M0 77Q64 83 110 131L177 106L229 127L303 79L320 82V260H0Z" fill="#0d5165" opacity=".3"/>
    <g class="eg-school">${fish}</g><g transform="translate(320 58) scale(-1 1)"><g class="eg-school eg-near">${fish}</g></g>
    ${repeat(30,i=>`<circle class="eg-bubble" style="--delay:-${(i*.67).toFixed(2)}s" cx="${(i*89)%320}" cy="${(i*123)%260}" r="${i%4+1}" stroke="#d2ffff" stroke-width=".7" fill="#dcfff7" fill-opacity=".24"/>`)}
    <path fill="#125168" d="M0 115Q132 142 181 123T320 106V260H0Z"/>
    ${kelp}
    <path fill="#173a55" d="M0 145L56 149L104 135L182 153L238 131L320 147V260H0Z"/>
    ${repeat(33,i=>`<ellipse cx="${(i*81)%333}" cy="${143+i*4}" rx="${13+i%8*3}" ry="${10+i%5*2}" fill="${['#275170','#224057','#2f5771','#32687b','#18415a','#243553','#1b3952'][i%7]}"/>`)}
    <path d="M0 186L33 189L57 204L120 186L175 197L225 181L286 199L320 179V260H0Z" fill="#142640" opacity=".45"/>
    ${repeat(56,i=>`<ellipse cx="${(i*97)%323}" cy="${140+i*2}" rx="${1+i%5}" ry="${1+i%3}" fill="#c5ffe8" opacity=".28"/>`)}
    <path d="M0 260V235Q12 236 22 250Q32 223 44 254Q62 242 89 255Q113 235 143 252L181 248L224 255Q238 238 258 249Q273 231 295 247Q300 226 320 229V260Z" fill="#192345"/>
  `);
  const otter=svg('0 0 108 108',`
    <path d="M39 73Q54 108 97 84Q85 107 55 103Q30 100 25 76Z" fill="#582f29"/>
    <g stroke="#49272b" stroke-width="2" fill="#8b452e">
      <ellipse cx="54" cy="64" rx="29" ry="35"/>
      <ellipse cx="54" cy="65" rx="21" ry="28" fill="#e4a062" stroke="none"/>
      <ellipse cx="36" cy="91" rx="11" ry="7" transform="rotate(-24 36 91)"/><ellipse cx="72" cy="91" rx="11" ry="7" transform="rotate(24 72 91)"/>
      <path d="M24 51Q12 66 28 70L46 67Q53 58 41 56L33 58ZM84 51Q96 66 80 70L62 67Q55 58 67 56L75 58Z"/>
      <circle cx="24" cy="21" r="9"/><circle cx="84" cy="21" r="9"/>
      <path d="M19 37Q19 4 54 4Q89 4 89 37Q89 59 54 59Q19 59 19 37Z" fill="#bc693b"/>
      <path d="M25 35Q36 17 54 28Q72 17 83 35Q89 56 54 58Q19 56 25 35" fill="#f3bd7a" stroke="none"/>
      <ellipse cx="54" cy="43" rx="17" ry="12" fill="#ffebbd" stroke="none"/>
      <g fill="#21182a" stroke="none"><circle cx="36" cy="33" r="4.4"/><circle cx="72" cy="33" r="4.4"/><path d="M47 36Q54 31 61 36Q54 48 47 36Z"/></g>
      <g fill="white" stroke="none"><circle cx="37" cy="31" r="1.45"/><circle cx="73" cy="31" r="1.45"/></g>
      <path d="M46 44Q50 49 54 42Q58 49 62 44" fill="none" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M39 41L12 37M39 44L10 47M69 41L96 37M69 44L98 47" stroke="#ffebbe" stroke-width="1.25"/>
    </g>
    <path d="M38 14Q45 9 57 9" stroke="#e59e59" stroke-linecap="round" stroke-width="3"/>
    <path d="M43 65Q40 59 46 60Q46 54 51 57Q54 52 57 57Q62 54 62 60Q68 59 65 65L57 74H51Z" fill="#ffbfa1" stroke="#853b35" stroke-width="1.5"/>
    <path d="M47 61L52 71M54 57V70M61 61L56 71" stroke="#d97259" stroke-width="1.5"/>
  `);
  const urchin=svg('0 0 64 64',`
    <circle cx="32" cy="32" r="23" fill="#2b1740" opacity=".44"/>
    ${repeat(25,i=>`<path transform="rotate(${i*14.4} 32 32)" fill="${['#e29aff','#9e72fa','#dda1ff'][i%3]}" stroke="#2b1b4a" stroke-width="1.4" stroke-linejoin="round" d="M28 24L32 ${i%3?2:6}L36 24Z"/>`)}
    <circle cx="32" cy="32" r="17" fill="#412170"/>
    ${repeat(10,i=>`<g transform="rotate(${i*36} 32 32)"><path fill="#a071f5" d="M29 26L32 13L35 26Z"/><circle fill="#f7c6ff" cx="32" cy="24" r="1.8"/></g>`)}
    <circle cx="32" cy="32" r="4" fill="#ffd2fe"/>`);
  const star=svg('0 0 64 64',`
    <path d="M32 4Q37 8 39 22Q65 18 57 27L42 38Q53 65 41 55L32 46Q7 66 16 48L22 38Q-7 18 12 21L25 22Q29 3 32 4Z" fill="#f98164" stroke="#ffc883" stroke-width="2"/>
    ${repeat(5,i=>`<path transform="rotate(${i*72} 32 32)" d="M32 25V10" stroke="#ffe298" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>`)}
    <circle cx="32" cy="32" r="4" fill="#ffde87"/>`);
  const food=shuffle([true,true,true,true,true,true,false,false,false,false]);
  board.innerHTML=pool+'<span class="eg-otter">'+otter+'</span>'+food.map((edible,i)=>
    `<button type="button" aria-label="${edible?'Urchin':'Sea star'} ${i+1}" style="left:${i%5*20}%;top:${(i<5?51:73)+Math.random()*3}%;--turn:${(i*47)%63-31}deg">${edible?urchin:star}</button>`).join('');
  const buttons=[...board.querySelectorAll('button')];
  const pet=board.querySelector('.eg-otter');
  const stalks=board.querySelectorAll('.eg-stalk');
  let fed=0;
  tell('0 / 6 urchins');
  return i=>{
    const b=buttons[i];
    if(!food[i]){
      tell('That’s a sea star. Look for purple spines.');
      tone(48,.3);
      if(!reduced && b.animate)b.animate([{transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:400});
      return;
    }
    b.setAttribute('aria-disabled','true');
    b.setAttribute('aria-label','Urchin eaten');
    if(!reduced && b.animate){
      pet.getAnimations?.().forEach(a=>a.cancel());
      const x=b.offsetLeft+b.offsetWidth/2-board.clientWidth/2;
      const y=b.offsetTop+b.offsetHeight/2-board.clientHeight*.26;
      const dive=`translate(${x*.91}px,${y*.85}px) rotate(${x*.19}deg) scale(.74)`;
      pet.animate([{transform:'none'},{transform:dive,offset:.38},{transform:dive,offset:.49},{transform:'none'}],{duration:780,easing:'ease-in-out'});
    }
    tone([57,62,64,66,69,74][fed],.52);
    fed++;
    const k=fed;
    wait(reduced?0:280,()=>{
      for(const stem of stalks)stem.style.setProperty('--growth',.32+.128*k);
      board.style.setProperty('--shoal',.22+.10*k);
    });
    tell(fed===6?'The kelp forest is back.':fed+' / 6 urchins');
    if(fed===6)finish(1450);
  };
}
