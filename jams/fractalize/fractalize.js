'use strict';
/* Fractalize page: the glass hero and sleeve, the Original / 9D listening deck, small conveniences.
   No libraries. Motion pauses off-screen and in hidden tabs, and stops for reduced-motion preferences. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = x => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

  /* ---------- the glass ----------
     A fluted glass wave folding onto itself, drawn live by glass.js: large in the hero, small as the demo's
     sleeve, where it glows with the music and folds further in for the 9D version. The still beneath each
     one shows until the first frame, stays for reduced motion, and returns if a device can't keep up. */
  function liveGlass(box, canvas, frameFor) {
    if (!box || !canvas || !window.FractalizeGlass || reduceMotion.matches) return null;
    const glass = window.FractalizeGlass.make(canvas, { onSlow: () => box.classList.remove('is-lit') });
    if (!glass.ok) return null;
    let visible = !('IntersectionObserver' in window);
    const run = () => {
      if (visible && !document.hidden && box.classList.contains('is-lit')) glass.start();
      else glass.stop();
    };
    const place = () => { glass.set('frame', frameFor()); glass.resize(); if (!glass.running()) glass.frame(glass.now()); };
    place();
    requestAnimationFrame(() => { glass.frame(glass.now()); box.classList.add('is-lit'); run(); });
    if (!visible) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(box);
    document.addEventListener('visibilitychange', run);
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) { glass.stop(); box.classList.remove('is-lit'); }
    });
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(canvas);
    return glass;
  }
  const narrow = window.matchMedia('(max-width: 650px)');
  const hero = document.querySelector('.fz-hero');
  const heroGlass = liveGlass(hero, hero && hero.querySelector('canvas.fz-glass'),
    () => (narrow.matches ? [0.5, 0.5, 0.8, 0] : [0.665, 0.47, 0.96, 0]));
  const sleeve = document.querySelector('.fz-listen .sleeve-frame');
  const sleeveGlass = liveGlass(sleeve, sleeve && sleeve.querySelector('canvas.fz-glass'), () => [0.5, 0.42, 0.84, 0]);
  const glasses = [heroGlass, sleeveGlass].filter(Boolean);

  /* ---------- the listening deck: demos, each as Original / 9D ---------- */
  const deck = document.querySelector('.fz-listen');
  if (deck) {
    const media = { original: deck.querySelector('#fz-original'), ninth: deck.querySelector('#fz-ninth') };
    const playButton = deck.querySelector('#fz-play');
    const modeButtons = [...deck.querySelectorAll('[data-mode]')];
    const wave = deck.querySelector('#wave');
    const scrub = deck.querySelector('#scrub');
    const elapsed = deck.querySelector('#fz-elapsed');
    const total = deck.querySelector('#fz-total');
    const nowLabel = deck.querySelector('#fz-now');
    const titleLabel = deck.querySelector('#fz-listen-title');
    const kindLabel = deck.querySelector('#fz-kind');
    const creditLine = deck.querySelector('#fz-credit');
    const picks = [...deck.querySelectorAll('[data-demo]')];
    const context = wave.getContext('2d');
    let demos = [], current = null;
    let data = null, mode = 'ninth', audio = null, gains = null, analyser = null, level = null, playing = false, frame = 0;

    const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const duration = m => (media[m].duration && isFinite(media[m].duration)) ? media[m].duration : (data ? data[m].duration : 0);

    function mapTime(to, t) {                       // same musical moment in the other version
      if (!data) return t;
      const knots = data.map;
      const [a, b] = to === 'ninth' ? [0, 1] : [1, 0];
      if (t <= knots[0][a]) return knots[0][b];
      for (let i = 0; i < knots.length - 1; i++) {
        const p = knots[i], q = knots[i + 1];
        if (t <= q[a]) return p[b] + (t - p[a]) * (q[b] - p[b]) / ((q[a] - p[a]) || 1);
      }
      return Math.min(duration(to), knots[knots.length - 1][b] + (to === 'ninth' ? t - knots[knots.length - 1][a] : 0));
    }

    function drawWave() {
      const box = wave.getBoundingClientRect();
      if (!data || box.width < 1) return;
      const width = Math.round(box.width), height = Math.round(box.height);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (wave.width !== Math.round(width * ratio) || wave.height !== Math.round(height * ratio)) {
        wave.width = Math.round(width * ratio);
        wave.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const peaks = data[mode].peaks;
      const bars = Math.min(peaks.length, Math.floor(width / 3.5));
      const step = width / bars, mid = height / 2, inset = 2;
      const progress = Math.min(1, (media[mode].currentTime || 0) / (duration(mode) || 1));
      const cursor = inset + progress * (width - 2 * inset);
      const g = context.createLinearGradient(0, 0, width, 0);
      g.addColorStop(0, '#ab7862'); g.addColorStop(.29, '#ac6a96'); g.addColorStop(.58, '#8c73a9');
      g.addColorStop(.84, '#719ab4'); g.addColorStop(1, '#7d9a9b');
      context.lineCap = 'round';
      context.lineWidth = Math.max(1.3, step * .48);
      context.beginPath();
      for (let i = 0; i < bars; i++) {
        const v = peaks[Math.min(peaks.length - 1, Math.floor((i + .5) * peaks.length / bars))] / 100;
        const half = Math.max(1.2, v * (mid - 4));
        const x = (i + .5) * step;
        context.moveTo(x, mid - half);
        context.lineTo(x, mid + half);
      }
      context.strokeStyle = g;
      context.globalAlpha = .7;
      context.stroke();
      context.save();
      context.beginPath(); context.rect(0, 0, cursor, height); context.clip();
      context.globalAlpha = .39; context.fillStyle = '#594273';
      context.globalCompositeOperation = 'source-atop'; context.fillRect(0, 0, width, height);
      context.restore();
      context.globalAlpha = 1;
      context.beginPath(); context.moveTo(cursor, 3); context.lineTo(cursor, height - 3);
      context.strokeStyle = '#544162'; context.lineWidth = 1.2; context.stroke();
    }
    function paint() {
      const t = media[mode].currentTime || 0;
      elapsed.textContent = fmt(t);
      total.textContent = fmt(duration(mode));
      scrub.value = String(Math.round(1000 * t / (duration(mode) || 1)));
      scrub.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(duration(mode)));
      drawWave();
    }
    function listen() {                              // how loud it is right now, 0..1, for the glass to glow with
      if (!analyser) return 0;
      analyser.getFloatTimeDomainData(level);
      let sum = 0;
      for (let i = 0; i < level.length; i++) sum += level[i] * level[i];
      const db = 10 * Math.log10(sum / level.length + 1e-12);
      return smooth((db + 42) / 30);
    }
    function tick() {
      paint();
      const glow = playing ? listen() : 0;
      glasses.forEach(g => g.set('glow', glow));
      if (playing) frame = requestAnimationFrame(tick);
    }
    function showMode() {
      modeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      deck.dataset.mode = mode;
      glasses.forEach(g => g.set('fold', mode === 'ninth' ? 1 : 0));
      nowLabel.textContent = (current ? current.title : titleLabel.textContent) + (mode === 'ninth' ? ', 9D' : ', original');
      paint();
    }
    function showPlaying() {
      deck.classList.toggle('playing', playing);
      playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      playButton.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    }
    function connect() {
      if (audio || !(window.AudioContext || window.webkitAudioContext)) return;
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        gains = {};
        analyser = audio.createAnalyser();
        analyser.fftSize = 1024;
        level = new Float32Array(analyser.fftSize);
        analyser.connect(audio.destination);
        for (const m of Object.keys(media)) {
          const source = audio.createMediaElementSource(media[m]);
          gains[m] = audio.createGain();
          gains[m].gain.value = m === mode ? 1 : 0;
          source.connect(gains[m]).connect(analyser);
        }
      } catch (error) { audio = null; gains = null; }
    }
    function report(event) {
      if (location.hostname !== 'samu.quest' || !/^\/jams\/fractalize\/?$/.test(location.pathname)) return;
      window.dispatchEvent(new CustomEvent('site:goal', { detail: { event } }));
    }
    async function play() {
      connect();
      if (audio && audio.state === 'suspended') await audio.resume();
      try {
        const player = media[mode];
        await player.play();
        const started = !playing && player === media[mode] && !player.paused;
        playing = true;
        showPlaying();
        cancelAnimationFrame(frame);
        tick();
        if (started) report('fractal_play');
      } catch (error) {
        playing = false;
        showPlaying();
      }
    }
    function pause() {
      Object.values(media).forEach(el => el.pause());
      playing = false;
      showPlaying();
      cancelAnimationFrame(frame);
      tick();
    }
    async function switchTo(next) {
      if (next === mode) return;
      const from = media[mode], to = media[next];
      to.currentTime = Math.max(0, Math.min(mapTime(next, from.currentTime || 0), duration(next) - 0.05));
      const previous = mode;
      mode = next;
      showMode();
      report('fractal_mode_changed');
      if (!playing) return;
      if (gains && audio) {
        const now = audio.currentTime;
        gains[next].gain.cancelScheduledValues(now);
        gains[next].gain.setValueAtTime(0, now);
        gains[next].gain.linearRampToValueAtTime(1, now + 0.35);
        gains[previous].gain.cancelScheduledValues(now);
        gains[previous].gain.setValueAtTime(gains[previous].gain.value, now);
        gains[previous].gain.linearRampToValueAtTime(0, now + 0.35);
        try { await to.play(); } catch (error) { /* stays on the previous voice */ }
        setTimeout(() => { if (mode !== previous) from.pause(); }, 420);
      } else {
        from.pause();
        try { await to.play(); } catch (error) { playing = false; showPlaying(); }
      }
    }

    playButton.addEventListener('click', () => (playing ? pause() : play()));
    modeButtons.forEach(b => b.addEventListener('click', () => switchTo(b.dataset.mode)));
    scrub.addEventListener('input', () => {
      media[mode].currentTime = (Number(scrub.value) / 1000) * duration(mode);
      paint();
    });
    Object.entries(media).forEach(([m, el]) => {
      el.addEventListener('loadedmetadata', () => { if (m === mode) paint(); });
      el.addEventListener('ended', () => { if (m === mode) { playing = false; showPlaying(); cancelAnimationFrame(frame); paint(); } });
    });
    document.querySelectorAll('[data-listen]').forEach(link => link.addEventListener('click', event => {
      event.preventDefault();
      deck.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
      if (!playing) play();
    }));
    if ('ResizeObserver' in window) new ResizeObserver(drawWave).observe(wave);
    function credit(parts) {                          // text and links, built as nodes
      creditLine.textContent = '';
      parts.forEach(part => {
        if (typeof part === 'string') { creditLine.append(part); return; }
        const link = document.createElement('a');
        link.href = part.href; link.textContent = part.text; link.target = '_blank'; link.rel = 'noopener';
        creditLine.append(link);
      });
    }
    function choose(id, start) {
      const next = demos.find(d => d.id === id);
      if (!next) return;
      if (next === current) { if (start && !playing) play(); return; }
      const resume = playing || start;
      if (playing) pause();
      current = next;
      data = { original: next.original, ninth: next.ninth, map: next.map };
      for (const m of Object.keys(media)) { media[m].src = next[m].src; media[m].currentTime = 0; }
      titleLabel.textContent = next.title;
      kindLabel.textContent = next.kind;
      credit(next.credit);
      picks.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.demo === next.id)));
      if (start) history.replaceState(null, '', '#demo-' + next.id);
      showMode();
      if (resume) play();
    }
    picks.forEach(b => b.addEventListener('click', () => choose(b.dataset.demo, true)));
    fetch(deck.dataset.demos).then(r => r.json()).then(list => {
      demos = list.demos || [];
      const asked = (location.hash.match(/^#demo-([\w-]+)$/) || [])[1];
      choose(demos.some(d => d.id === asked) ? asked : (demos[0] && demos[0].id), false);
      if (asked) deck.scrollIntoView({ block: 'center' });
    }).catch(() => {});
    showMode();
  }

  /* ---------- small conveniences ---------- */
  const notice = document.getElementById('fz-status');
  let noticeTimer;
  const say = text => {
    if (!notice) return;
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2400);
  };
  document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(button.dataset.copy); say('Copied'); } catch (error) { say('Select the text to copy it'); }
  }));
  const counts = document.querySelectorAll('[data-stars]');
  if (counts.length) {
    fetch('https://api.github.com/repos/starrybodies/fractalize', { headers: { Accept: 'application/vnd.github+json' } })
      .then(r => (r.ok ? r.json() : null))
      .then(repo => {
        if (!repo || !(repo.stargazers_count > 0)) return; // a zero reads worse than no number
        counts.forEach(el => { el.textContent = repo.stargazers_count.toLocaleString('en'); el.hidden = false; });
      })
      .catch(() => {});
  }
})();
