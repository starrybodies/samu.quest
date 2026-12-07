'use strict';
/* Fractalize page: the harmonic-light hero, the Original / 9D listening deck, small conveniences.
   No libraries. Motion pauses off-screen and in hidden tabs, and stops for reduced-motion preferences. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = x => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

  /* ---------- harmonic light ----------
     Threads of light on a harmonic ladder (x1, x2, x3, x4, x5, x6, x8). Each rung carries the same wave
     at k times the frequency, with two fading echoes behind it; one voice glides between rungs; now and
     then a harmonic catches the light. */
  const RUNGS = [1, 2, 3, 4, 5, 6, 8];
  const GLOW = ['255,204,158', '245,164,203', '198,171,243', '143,195,239', '164,225,208'];
  const CORE = ['212,146,92', '206,108,166', '142,114,214', '92,150,210', '88,176,158'];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeLight(canvas, options = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const random = rng(options.seed || 9);
    const glints = [];
    let W = 1, H = 1, ratio = 1, portrait = false, nextGlint = 0;

    function resize() {
      const box = canvas.getBoundingClientRect();
      ratio = Math.min(window.devicePixelRatio || 1, options.maxRatio || 2);
      W = Math.max(1, Math.round(options.width || box.width));
      H = Math.max(1, Math.round(options.height || box.height));
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      portrait = H > W * 0.8;
    }
    function rungY(k) {
      const top = options.top != null ? options.top : (portrait ? 0.09 : 0.15);
      const bottom = options.bottom != null ? options.bottom : (portrait ? 0.64 : 0.82);
      return H * (bottom - (bottom - top) * Math.log2(k) / 3);
    }
    function waveY(k, x, t, base) {
      const lambda = W * 0.95 / k;
      const a = H * (portrait ? 0.036 : 0.06) / Math.sqrt(k);
      return base + a * Math.sin(2 * Math.PI * x / lambda - t * 0.33 * Math.sqrt(k) + k * 1.7)
        + a * 0.4 * Math.sin(2 * Math.PI * x / (lambda * 2.6) + t * 0.19 + k * 0.6);
    }
    function envelope(u) {                       // keep the left side clear for the words, on wide layouts
      if (portrait || options.full) return 1;
      return smooth((u - 0.2) / 0.36);
    }
    function sheen(alpha, shift, palette) {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        const color = palette ? palette[(Math.floor(u * 4 + shift) % 5 + 5) % 5] : '255,255,255';
        g.addColorStop(u, `rgba(${color},${(alpha * envelope(u)).toFixed(3)})`);
      }
      return g;
    }
    function thread(k, t, base, alpha, shift, width) {
      const step = Math.max(3, W / 260);
      ctx.beginPath();
      for (let x = -step; x <= W + step; x += step) {
        const y = waveY(k, x, t, base);
        if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = sheen(alpha * 0.34, shift, GLOW);          // pastel glow
      ctx.lineWidth = width * 7;
      ctx.stroke();
      ctx.strokeStyle = sheen(alpha * 0.55, shift + 0.5, GLOW);
      ctx.lineWidth = width * 2.6;
      ctx.stroke();
      ctx.strokeStyle = sheen(alpha * 0.82, shift, CORE);          // iridescent core
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.strokeStyle = sheen(alpha * 0.95, shift, null);          // glassy highlight
      ctx.lineWidth = Math.max(0.5, width * 0.32);
      ctx.stroke();
    }
    function twinkle(x, y, a, size) {
      const r = size * 2.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.18, `rgba(255,236,214,${0.85 * a})`);
      g.addColorStop(0.45, `rgba(240,170,214,${0.32 * a})`);
      g.addColorStop(0.75, `rgba(170,160,240,${0.14 * a})`);
      g.addColorStop(1, 'rgba(170,200,240,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - size * 3); ctx.lineTo(x, y + size * 3);
      ctx.moveTo(x - size * 2, y); ctx.lineTo(x + size * 2, y);
      ctx.strokeStyle = `rgba(214,150,200,${0.35 * a})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.95 * a})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    function draw(t) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      RUNGS.forEach((k, i) => {
        const base = rungY(k);
        const breathe = 0.72 + 0.28 * Math.sin(t * 0.37 + i * 1.3);
        for (let e = 2; e >= 0; e--) {
          const alpha = [1, 0.42, 0.17][e] * breathe / Math.pow(k, 0.3);
          thread(k, t - e * 0.95, base + e * 2.6, alpha, i * 0.7 + e * 0.5, (2.3 / Math.sqrt(k)) * (e ? 0.75 : 1));
        }
      });
      const cycle = 10.5;
      const phase = (t % cycle) / cycle;
      const step = Math.floor(t / cycle) % (RUNGS.length - 1);
      const s = smooth((phase - 0.3) / 0.45);
      const kA = RUNGS[step], kB = RUNGS[step + 1];
      const glow = Math.sin(Math.PI * Math.min(1, phase / 0.92));
      if (glow > 0.01) thread(kA + (kB - kA) * s, t, rungY(kA) + (rungY(kB) - rungY(kA)) * s, 0.95 * glow, 2.2, 1.35);
      if (t >= nextGlint || t < nextGlint - 5) {
        const k = RUNGS[Math.floor(random() * RUNGS.length)];
        const u = (portrait || options.full) ? 0.06 + random() * 0.88 : 0.46 + random() * 0.5;
        glints.push({ k, x: u * W, born: t, life: 1.3 + random() * 0.8, size: 4.5 + random() * 5 });
        nextGlint = t + 0.45 + random() * 1.0;
      }
      for (let i = glints.length - 1; i >= 0; i--) {
        const g = glints[i];
        const age = (t - g.born) / g.life;
        if (age >= 1 || age < 0) { glints.splice(i, 1); continue; }
        twinkle(g.x, waveY(g.k, g.x, t, rungY(g.k)), Math.pow(Math.sin(Math.PI * age), 2), g.size);
      }
    }
    resize();
    return { draw, resize };
  }
  window.__fractalizeLight = makeLight;          // also used to render the page's still images

  const hero = document.querySelector('.fz-hero');
  const heroCanvas = hero && hero.querySelector('canvas.fz-light');
  const light = heroCanvas && makeLight(heroCanvas);
  if (light) {
    hero.classList.add('is-lit');
    let raf = 0, last = 0, visible = true;
    const start = performance.now();
    const still = 14;
    const loop = now => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      light.draw(still + (now - start) / 1000);
    };
    const run = () => { if (!raf && visible && !document.hidden && !reduceMotion.matches) raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    light.draw(still);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) run(); else stop(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else run(); });
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', () => { stop(); light.draw(still); run(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { light.resize(); light.draw(still + (performance.now() - start) / 1000); }).observe(heroCanvas);
    run();
  }

  /* ---------- the listening deck: Original / 9D ---------- */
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
    const context = wave.getContext('2d');
    let data = null, mode = 'ninth', audio = null, gains = null, playing = false, frame = 0;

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
    function tick() { paint(); if (playing) frame = requestAnimationFrame(tick); }
    function showMode() {
      modeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      deck.dataset.mode = mode;
      nowLabel.textContent = mode === 'ninth' ? 'Prism, 9D' : 'Prism, original';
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
        for (const m of Object.keys(media)) {
          const source = audio.createMediaElementSource(media[m]);
          gains[m] = audio.createGain();
          gains[m].gain.value = m === mode ? 1 : 0;
          source.connect(gains[m]).connect(audio.destination);
        }
      } catch (error) { audio = null; gains = null; }
    }
    async function play() {
      connect();
      if (audio && audio.state === 'suspended') await audio.resume();
      try {
        await media[mode].play();
        playing = true;
        showPlaying();
        cancelAnimationFrame(frame);
        tick();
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
      paint();
    }
    async function switchTo(next) {
      if (next === mode) return;
      const from = media[mode], to = media[next];
      to.currentTime = Math.max(0, Math.min(mapTime(next, from.currentTime || 0), duration(next) - 0.05));
      const previous = mode;
      mode = next;
      showMode();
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
    fetch(deck.dataset.demo).then(r => r.json()).then(d => { data = d; showMode(); }).catch(() => {});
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
