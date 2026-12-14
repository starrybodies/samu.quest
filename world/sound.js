// A slow, six-beat score in D. Each completed challenge brings in one more part.
// The audio clock plays the music independently of the 3D render loop.
const score = [
  // bass, bowed chord, harp, upper voice
  [38, 50, 57, 64, 66, 69],
  [43, 50, 59, 66, 69, 71],
  [47, 54, 57, 62, 66, 69],
  [45, 52, 57, 62, 64, 66],
  [43, 50, 57, 59, 62, 69],
  [42, 50, 57, 64, 66, 74],
  [40, 52, 55, 62, 66, 71],
  [45, 52, 59, 62, 64, 69],
];
const beat = .94;
const frequency = midi => 440 * Math.pow(2, (midi - 69) / 12);

export function createSound() {
  let ctx, master, hall, noise, bow, harp, flute, timer, muteTimer;
  let enabled = false, disposed = false, depth = 0, bar = 0, next = 0, foot = 1;
  const recent = new Map(), voices = new Set();

  function gain(target, amount) {
    const node = ctx.createGain();
    node.gain.value = amount;
    node.connect(target);
    return node;
  }
  function route(node, pan, wet = true) {
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      node.connect(stereo);
      node = stereo;
    }
    node.connect(master);
    if (wet) node.connect(hall);
  }
  function initialize() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    ctx = new Audio();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 9;
    limiter.ratio.value = 6;
    limiter.attack.value = .004;
    limiter.release.value = .28;
    limiter.connect(ctx.destination);
    master = gain(limiter, 0);

    // A short stereo impulse with soft early reflections and a dark tail.
    const rate = ctx.sampleRate;
    const room = ctx.createBuffer(2, Math.floor(rate * 1.85), rate);
    for (let c = 0; c < 2; c++) {
      const channel = room.getChannelData(c);
      let air = 0;
      for (let i = 0; i < channel.length; i++) {
        const t = i / rate;
        air += .29 * (Math.random() * 2 - 1 - air);
        channel[i] = air * Math.min(1, t * 30) * Math.exp(-3.9 * t);
      }
    }
    hall = ctx.createConvolver();
    hall.buffer = room;
    hall.connect(gain(master, .72));
    const wave = partials => ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
    bow = wave([0, 1, .29, .14, .068, .031, .012]);
    harp = wave([0, 1, .33, .06, .04, .017]);
    flute = wave([0, 1, .052, .12, .019]);

    // Two overlapping wave trains share the same low-passed noise buffer.
    noise = ctx.createBuffer(1, Math.floor(rate * 5.7), rate);
    const samples = noise.getChannelData(0);
    let wash = 0;
    for (let i = 0; i < samples.length; i++) {
      wash = .92 * wash + .18 * (Math.random() * 2 - 1);
      samples[i] = wash * Math.min(1, i / 96, (samples.length - i) / 96);
    }
    for (const side of [-1, 1]) {
      const sea = ctx.createBufferSource(), surf = ctx.createBiquadFilter();
      sea.buffer = noise;
      sea.loop = true;
      sea.playbackRate.value = 1 + side * .125;
      surf.type = 'bandpass';
      surf.frequency.value = 700 + 110 * side;
      surf.Q.value = .55;
      sea.connect(surf);
      const tide = ctx.createGain(), swell = ctx.createOscillator();
      tide.gain.value = .055;
      swell.frequency.value = .097 + side * .015;
      swell.connect(gain(tide.gain, .036));
      surf.connect(tide);
      route(tide, side * .75, false);
      swell.start();
      sea.start(0, side === 1 ? 1.6 : 0);
    }
  }

  function envelope(source, at, attack, duration, amplitude, pan, wet = true) {
    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(amplitude, at + attack);
    // Bowed sounds linger across changes. Struck tones let the pitch ring
    // for a moment before their quieter partials trail off.
    const bowed = attack >= .8;
    volume.gain.linearRampToValueAtTime(amplitude * (bowed ? .56 : .31),
      at + attack + (duration - attack) * (bowed ? .41 : .21));
    volume.gain.exponentialRampToValueAtTime(.00002, at + duration);
    source.connect(volume);
    route(volume, pan, wet);
  }
  function note(at, midi, duration, amplitude, pan = 0, voice = harp, attack = .012, slide = 0) {
    const osc = ctx.createOscillator();
    if (voice) osc.setPeriodicWave(voice);
    osc.frequency.setValueAtTime(frequency(midi), at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(frequency(midi + slide), at + duration * .6);
    envelope(osc, at, attack, duration, amplitude, pan);
    voices.add(osc);
    osc.onended = () => voices.delete(osc);
    osc.start(at);
    osc.stop(at + duration);
  }
  function glass(at, midi, amplitude, pan = 0, duration = 1.9) {
    note(at, midi, duration, amplitude, pan, null);
    note(at, midi + 12.05, duration * .72, amplitude * .22, -pan, null, .006);
    note(at, midi + 19.16, duration * .32, amplitude * .087, pan, null, .004);
  }
  function breeze(at, duration, pitch, amplitude, pan = 0) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(pitch, at);
    filter.frequency.exponentialRampToValueAtTime(pitch * .2, at + duration);
    source.connect(filter);
    envelope(filter, at, duration * .19, duration, amplitude, pan, false);
    source.start(at, Math.random() * 2, duration);
  }
  function phrase(at, index) {
    const [root, a, b, c, d, e] = score[index % score.length];
    const side = index % 2 ? -1 : 1;
    [a, b, c].forEach((m, i) => {
      const pan = .42 * (i - 1);
      const time = at + i * .13;
      note(time, m, 10.4, .028, pan, bow, 2.3);
      note(time, m + .049, 9.6, .016, -pan, flute, 3.4);
    });
    if (depth >= 1) note(at, root, 10.8, .048, 0, bow, 1.9);
    if (depth >= 2) {
      note(at + beat, d, 3.3, .031, side * .4);
      note(at + beat * 2.5, b, 2.9, .024, side * .16);
      note(at + beat * 4, c, 3, .028, -side * .34);
    }
    if (depth >= 3) note(at + .6, d, 8.2, .018, -.37 * side, flute, 2.8);
    if (depth >= 4 && side > 0) {
      note(at + beat * 2, e, 5.8, .022, .23, flute, 1.05);
      note(at + beat * 4.5, d, 4.5, .015, -.26, flute, .85);
    }
    if (depth >= 5 && side < 0) {
      breeze(at, 3.6, 2300, .044, -.6);
      glass(at + beat, e + 12, .012, -.45, 3.8);
      glass(at + beat * 3.5, d + 12, .009, .52, 3.2);
    }
    if (depth >= 6) {
      note(at, a + 12, 9.5, .016, side * .56, bow, 3.3);
      note(at + beat * 5, e, 4, .021, .3);
    }
  }
  function schedule() {
    if (!enabled || document.hidden || !ctx) return;
    const now = ctx.currentTime;
    if (next < now + .5) {
      next = Math.max(next, now + .025);
      phrase(next, bar++);
      next += 6 * beat;
    }
  }
  function ready() {
    return enabled && ctx?.state === 'running' && !document.hidden;
  }
  function tone(midi, duration = 1) {
    if (!ready() || !Number.isFinite(midi)) return;
    glass(ctx.currentTime + .008, Math.max(24, Math.min(99, midi)), .107, 0,
      Math.max(.1, Math.min(5, Number(duration) || 1)));
  }
  function cue(name) {
    if (!ready()) return;
    const t = ctx.currentTime + .01;
    if (t - recent.get(name) < (name === 'walk' ? .19 : .09)) return;
    recent.set(name, t);
    const ripple = (pitches, step, volume) => pitches.forEach((m, i) =>
      glass(t + i * step, m, volume, (i % 3 - 1) * .32));
    switch (name) {
      case 'walk':
        foot *= -1;
        breeze(t, .19, 1350 + foot * 190, .14, foot * .19);
        note(t, 48 + foot, .14, .038, foot * .12, null, .014, -10);
        break;
      case 'dash':
        breeze(t, .75, 3600, .21, .14);
        note(t, 52, .66, .043, -.21, flute, .08, 12);
        break;
      case 'jump':
        note(t, 62, .49, .051, 0, flute, .049, 7);
        breeze(t, .36, 1900, .12);
        break;
      case 'fox':
        note(t, 73, .26, .058, -.15, flute, .032, 4);
        note(t + .15, 81, .45, .051, .16, flute, .046, -5);
        break;
      case 'arrive': ripple([57, 64, 66], .15, .06); break;
      case 'star': ripple([74, 81, 86, 90], .103, .061); break;
      case 'win':
        note(t, 50, 4, .065, 0, bow, .22);
        ripple([62, 66, 69, 76, 81], .14, .076);
        break;
      case 'finale':
        [38, 50, 57, 62, 66, 76].forEach((m, i) =>
          note(t + i * .22, m, 10, .052 - i * .004, (i - 2) * .16, bow, 1.3));
        breeze(t, 3.6, 2600, .2);
        ripple([62, 69, 74, 78, 81, 83, 88, 86], .255, .073);
        glass(t + 3.1, 81, .05, -.33, 5);
        glass(t + 3.6, 74, .056, .3, 5.8);
        break;
    }
  }

  function suspend() {
    if (ctx && ctx.state !== 'closed') ctx.suspend().catch(() => {});
  }
  function visibility() {
    if (!enabled) return;
    if (document.hidden) suspend();
    else ctx.resume().then(schedule).catch(() => {});
  }
  async function enable(value) {
    if (disposed) return false;
    clearTimeout(muteTimer);
    clearInterval(timer);
    enabled = Boolean(value);
    if (!enabled) {
      if (ctx) {
        master.gain.setTargetAtTime(0, ctx.currentTime, .018);
        muteTimer = setTimeout(() => {
          // A later unmute should start a fresh phrase, even mid-celebration.
          for (const voice of voices) voice.stop();
          voices.clear();
          recent.clear();
          next = 0;
          suspend();
        }, 110);
      }
      return false;
    }
    try {
      if (!ctx) initialize();
      if (!document.hidden) await ctx.resume();
      if (!enabled || disposed) return false;
      master.gain.setTargetAtTime(.88, ctx.currentTime, .055);
      schedule();
      clearInterval(timer);
      timer = setInterval(schedule, 250);
      return true;
    } catch {
      enabled = false;
      ctx?.close().catch(() => {});
      ctx = null;
      voices.clear();
      next = 0;
      recent.clear();
      return false;
    }
  }
  document.addEventListener('visibilitychange', visibility);
  return {
    enable, tone, cue,
    level(n) { depth = Math.max(0, Math.min(6, Math.floor(n) || 0)); },
    dispose() {
      disposed = true;
      enabled = false;
      clearTimeout(muteTimer);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      ctx?.close().catch(() => {});
      ctx = null;
      voices.clear();
    },
  };
}
