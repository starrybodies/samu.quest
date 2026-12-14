(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const remember = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  function refresh() {
    const dark = root.dataset.theme === 'dark';
    const still = root.classList.contains('still');
    const switchLabel = dark ? 'Switch to light mode' : 'Switch to dark mode';
    $('#theme').setAttribute('aria-label', switchLabel);
    $('#theme').title = switchLabel;
    $('meta[name="theme-color"]').content = dark ? '#171326' : '#f9f1ee';
    $('#motion').title = still ? 'Play motion' : 'Pause motion';
    $('#motion').setAttribute('aria-label', $('#motion').title);
    window.dispatchEvent(new Event('scenechange'));
  }
  $('#theme').onclick = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    remember('samu-quest-theme',root.dataset.theme);
    refresh();
  };
  $('#motion').onclick = () => {
    const still = root.classList.toggle('still');
    remember('samu-still', still ? 'yes' : 'no');
    refresh();
  };
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event => {
    if(event.matches){ root.classList.add('still'); refresh(); }
  });
  refresh();

  const toggle = $('.mobile-toggle'), nav = $('#nav');
  function menu(open) {
    nav.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
    if(open) nav.querySelector('a').focus({preventScroll:true});
  }
  toggle.onclick = () => menu(!nav.classList.contains('open'));
  document.addEventListener('click',event => { if (!toggle.contains(event.target)) menu(false); });
  document.addEventListener('focusin',event => {if(!nav.contains(event.target) && !toggle.contains(event.target))menu(false)});
  document.addEventListener('keydown',event => {
    if(event.key==='Escape' && nav.classList.contains('open')){menu(false);toggle.focus();}
  });
  const notice = $('#notice');
  let noticeTimer;
  function announce(message) {
    notice.textContent = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(()=> notice.textContent='',3200);
  }
  $('#copy').onclick = async () => {
    try {await navigator.clipboard.writeText('hi@samu.quest'); announce('Email address copied');}
    catch {announce('Email me at hi@samu.quest');}
  };
  const music = $('#music'), score = $('#score');
  music.volume = .58;
  function playing() {
    const active = !music.paused;
    score.setAttribute('aria-pressed',String(active));
    score.lastElementChild.textContent = active ? 'Sound on' : 'Sound off';
    score.title = (active ? 'Pause' : 'Play')+' the score from Chlorophilia';
  }
  music.addEventListener('play',playing);
  music.addEventListener('pause',playing);
  score.onclick = async () => {
    if(!music.paused) return music.pause();
    try {await music.play();} catch {playing();announce('Couldn’t play the score. Try again.');}
  };
  window.addEventListener('pagehide',() => music.pause());

  const exhibits = $('.exhibits');
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.onclick = () => {
      exhibits.dataset.mode = btn.dataset.view;
      document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    };
  });
  const viewer = $('#viewer'), stage = $('.stage'), open = $('.viewer-head a');
  let resume = false;
  function show(event) {
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;
    event.preventDefault();
    const link = event.currentTarget;
    const talk = link.hasAttribute('data-talk');
    const title = talk ? 'At the United Nations' : link.dataset.title || link.querySelector('h3')?.textContent || link.textContent.trim();
    const set = link.hasAttribute('data-set');
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = talk ? 'fullscreen; encrypted-media; picture-in-picture' : 'fullscreen; autoplay';
    if(link.origin==='https://starrybodies.com' && link.pathname==='/sky') {
      // Let Sky request its own browser permissions after the visitor opens it.
      frame.allow += '; geolocation https://starrybodies.com; accelerometer https://starrybodies.com; gyroscope https://starrybodies.com; magnetometer https://starrybodies.com';
    }
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = talk ? 'https://www.youtube.com/embed/etqUCny5tCk?start=4&rel=0' : set ? 'https://w.soundcloud.com/player/?url='+encodeURIComponent(link.href)+'&auto_play=false&visual=true&hide_related=true' : link.href;
    $('#project-name').textContent = title;
    open.href = link.href;
    open.textContent = talk ? 'YouTube' : set ? 'SoundCloud' : 'Open site';
    const loading = document.createElement('p');
    loading.textContent = 'Opening '+title+'…';
    frame.onload = () => loading.remove();
    resume = !music.paused;
    music.pause();
    stage.replaceChildren(loading,frame);
    viewer.showModal();
    viewer.classList.toggle('audio-viewer',set);
    $('.viewer-head button').focus();
    window.dispatchEvent(new Event('scenechange'));
  }
  document.querySelectorAll('[data-preview],[data-set],[data-talk]').forEach(link=>{
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',show);
  });
  $('.viewer-head button').onclick = () => viewer.close();
  viewer.addEventListener('click',event=>{ if (event.target===viewer) viewer.close(); });
  viewer.addEventListener('close',()=>{
    stage.replaceChildren();
    if(resume) music.play().catch(playing);
    window.dispatchEvent(new Event('scenechange'));
  });

  document.querySelectorAll('.secret-dialog').forEach(dialog => {
    dialog.addEventListener('toggle',() => window.dispatchEvent(new Event('scenechange')));
  });
  document.querySelectorAll('.companies a').forEach(link => {
    link.addEventListener('click',event => {
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const role = document.getElementById(link.hash.slice(1));
      if(role) role.open = true;
    });
  });

  // Keep incoming links to the earlier portfolio sections useful.
  function followHash() {
    const key = location.hash.slice(1);
    const detail = document.getElementById(key)?.closest('details');
    if(detail) detail.open = true;
    if(['overshoot','noog','gaias','unfurl','alchememes'].includes(key)) {
      location.replace('/projects/#'+key);
    }
    if(['shipped-personal-work','projects-title'].includes(key)) $('#projects').scrollIntoView();
  }
  window.addEventListener('hashchange',followHash);
  followHash();
})();

// Make room for the exact number of lines in each card, even at larger text sizes.
if (window.ResizeObserver) {
  const captions = new ResizeObserver(entries => {
    for (const {target,contentRect} of entries) {
      target.parentElement.style.setProperty('--lift', (contentRect.height+8)+'px');
    }
  });
  document.querySelectorAll('.exhibit p').forEach(summary => captions.observe(summary));
}
