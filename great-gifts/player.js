'use strict';

const find = id => document.getElementById(id);
const audio = find('audio');
const seek = find('scrub');
const wave = find('wave');
const sleeve = find('art');
const context = wave.getContext('2d');
const directAudioOrigin = 'https://great-gifts-session-audio.gaiaai.chatgpt.site';
const roomPattern = /^([\w-]{24})(?:\/(\d{1,2}))?\/?$/;
let session;
let sessionKey;
let mediaFolder;
let selected = 0;
let pendingSeek = null;
let isScrubbing = false;
let noticeTimer;
const rows = [];

function clock(seconds) {
  const total = Math.max(0, Math.floor(seconds + 0.00001));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const last = String(total % 60).padStart(2, '0');
  return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + last : minutes + ':' + last;
}
function fileSize(bytes) {
  return new Intl.NumberFormat(undefined, {maximumFractionDigits:1}).format(bytes / 1e6) + ' MB';
}
function safeTime(seconds, max) {
  return Math.min(Math.max(0, seconds), max);
}
function linkParts() {
  const fragment = location.hash.slice(1);
  if (fragment) return fragment.match(roomPattern);
  const prefix = '/great-gifts/listen/';
  if (location.pathname.startsWith(prefix)) return location.pathname.slice(prefix.length).match(roomPattern);
  const { room, track } = find('session-catalog').dataset;
  return room ? [null, room, track || undefined] : null;
}
function openingTrack(requested) {
  const count = session.tracks.length;
  if (requested !== undefined) return Math.min(count - 1, Math.max(0, Number(requested) - 1));
  if (count < 2) return 0;

  // On a fresh tab all songs are equally likely. Reloads also get a different opening.
  let last = -1;
  try { last = Number(sessionStorage.getItem('great-gifts-opening')) - 1; } catch {}
  const skipLast = Number.isInteger(last) && last >= 0 && last < count;
  let index = Math.floor(Math.random() * (skipLast ? count - 1 : count));
  if (skipLast && index >= last) index++;
  try { sessionStorage.setItem('great-gifts-opening', String(index + 1)); } catch {}
  return index;
}
function roomLink(index = null) {
  const track = index === null ? '' : '/' + String(index + 1).padStart(2, '0');
  const albumPath = find('session-catalog').dataset.albumPath || '/great-gifts/listen/' + sessionKey;
  return new URL(albumPath + track, location.origin).href;
}
// Keep the catalog in the page so opening the player never needs an audio-host request.
// The unlisted link unlocks it without publishing the listening key in this repository.
async function readCatalog(key) {
  const bytes = Uint8Array.from(atob(find('session-catalog').textContent.trim()), ch => ch.charCodeAt(0));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('great-gifts-catalog/v1/' + key));
  const cipher = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes.subarray(0, 12)}, cipher, bytes.subarray(12));
  return JSON.parse(new TextDecoder().decode(plain));
}
function mediaUrl(file, download = false) {
  const url = new URL(encodeURIComponent(file), mediaFolder);
  if (download) url.searchParams.set('download', '1');
  return url.href;
}
function notify(message) {
  clearTimeout(noticeTimer);
  find('notice').textContent = message;
  noticeTimer = setTimeout(() => { find('notice').textContent = ''; }, 2500);
}
async function share(index = null) {
  if (!session) return;
  const url = roomLink(index);
  const title = index === null ? 'Great Gifts' : session.tracks[index].title + ' · Great Gifts';
  if (navigator.share) {
    try { await navigator.share({ title, url }); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    notify(index === null ? 'Session link copied' : 'Track link copied');
  } catch {
    find('share-url').value = url;
    find('share-dialog').showModal();
    find('share-url').select();
  }
}
function drawWave(progress) {
  if (!session || !context) return;
  const box = wave.getBoundingClientRect();
  if (box.width < 1) return;
  const width = Math.round(box.width);
  const height = Math.round(box.height);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (wave.width !== Math.round(width * ratio) || wave.height !== Math.round(height * ratio)) {
    wave.width = Math.round(width * ratio);
    wave.height = Math.round(height * ratio);
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const samples = session.tracks[selected].peaks;
  const bars = Math.min(samples.length, Math.floor(width / 3.5));
  const step = width / bars;
  const inset = 2;
  const midpoint = height / 2;
  const cursor = inset + safeTime(progress, 1) * (width - 2 * inset);
  const gradient = context.createLinearGradient(0, 0, width, 0);
  gradient.addColorStop(0, '#ab7862');
  gradient.addColorStop(.29, '#ac6a96');
  gradient.addColorStop(.58, '#8c73a9');
  gradient.addColorStop(.84, '#719ab4');
  gradient.addColorStop(1, '#7d9a9b');
  context.lineCap = 'round';
  context.lineWidth = Math.max(1.3, step * .48);
  context.beginPath();
  for (let i = 0; i < bars; i++) {
    const magnitude = samples[Math.min(samples.length - 1, Math.floor((i + .5) * samples.length / bars))] / 100;
    const half = Math.max(1.2, magnitude * (midpoint - 4));
    const x = (i + .5) * step;
    context.moveTo(x, midpoint - half);
    context.lineTo(x, midpoint + half);
  }
  context.strokeStyle = gradient;
  context.globalAlpha = .70;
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
function localTime() {
  if (!session) return 0;
  const track = session.tracks[selected];
  const position = pendingSeek ?? audio.currentTime;
  return safeTime(position - track.start, track.duration);
}
function showTime(elapsed) {
  const track = session.tracks[selected];
  find('elapsed').textContent = clock(elapsed);
  seek.value = String(elapsed);
  seek.setAttribute('aria-valuetext', clock(elapsed) + ' of ' + clock(Math.round(track.duration)));
  drawWave(elapsed / track.duration);
}
function updateMediaSession() {
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
  const track = session.tracks[selected];
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title, artist: 'Great Gifts Session', album: 'Great Gifts',
    artwork: [{ src: mediaUrl(track.cover.image), sizes: '960x960', type: 'image/jpeg' }]
  });
}
function select(index) {
  if (!session || index < 0 || index >= session.tracks.length) return;
  rows[selected]?.removeAttribute('aria-current');
  rows[selected]?.querySelector('.row-num').replaceChildren(String(selected + 1).padStart(2, '0'));
  selected = index;
  const track = session.tracks[index];
  document.title = track.title + ' · Great Gifts · samu.quest';
  sleeve.alt = track.cover.description;
  const cover = mediaUrl(track.cover.image);
  if (sleeve.src !== cover) sleeve.src = cover;
  const row = rows[index];
  row.setAttribute('aria-current', 'true');
  const bars = document.createElement('span');
  bars.className = 'bars'; bars.setAttribute('aria-hidden','true');
  for (let i = 0; i < 3; i++) bars.append(document.createElement('i'));
  row.querySelector('.row-num').replaceChildren(bars);
  find('track-label').textContent = 'Track ' + String(track.number).padStart(2, '0') + ' / ' + session.tracks.length;
  find('track-title').textContent = track.title;
  find('length').textContent = clock(Math.round(track.duration));
  find('save-aac').href = mediaUrl(track.file, true);
  find('save-flac').href = mediaUrl(track.flacFile, true);
  find('aac-size').textContent = fileSize(track.bytes);
  find('flac-size').textContent = fileSize(track.flacBytes);
  find('download-heading').textContent = track.title;
  find('download-track').setAttribute('aria-label','Save ' + track.title);
  find('track-share').setAttribute('aria-label','Share ' + track.title);
  find('next').disabled = index === session.tracks.length - 1;
  if (!find('play-error').hidden) showPlaybackRecovery();
  seek.max = String(track.duration);
  updateMediaSession();
}
function applySeek() {
  if (pendingSeek === null || audio.readyState < 1) return;
  const target = pendingSeek;
  audio.currentTime = Number.isFinite(audio.duration) ? Math.min(target, audio.duration) : target;
  pendingSeek = null;
}
function seekTo(seconds) {
  pendingSeek = safeTime(seconds, session.duration);
  applySeek();
}
function showPlaybackRecovery() {
  if (!session) return;
  const track = session.tracks[selected];
  const link = document.createElement('a');
  link.href = new URL('/sessions/' + sessionKey + '/' + encodeURIComponent(track.file), directAudioOrigin).href;
  link.textContent = 'Open ' + track.title + ' directly';
  const message = find('play-error');
  message.replaceChildren('Tap play to retry, or ', link, '.');
  message.hidden = false;
}
async function playAudio() {
  if (!session) return;
  find('play-error').hidden = true;
  if (audio.error) {
    pendingSeek = session.tracks[selected].start;
    audio.load();
  }
  try { await audio.play(); }
  catch (error) {
    if (error.name === 'AbortError') return;
    showPlaybackRecovery();
  }
}
function jump(index, startPlaying = true) {
  if (!session || !session.tracks[index]) return;
  isScrubbing = false;
  select(index);
  seekTo(session.tracks[index].start);
  showTime(0);
  if (startPlaying) playAudio();
}
function toggle() {
  if (!session) return;
  if (audio.ended) jump(0);
  else if (audio.paused) playAudio();
  else audio.pause();
}
function previous() {
  if (!session) return;
  const index = localTime() > 3 ? selected : Math.max(0, selected - 1);
  jump(index, !audio.paused);
}
function next() {
  if (session && selected < session.tracks.length - 1) jump(selected + 1, !audio.paused);
}
function progress() {
  if (!session || isScrubbing || pendingSeek !== null || audio.seeking) return;
  const position = audio.currentTime;
  let index = session.tracks.length - 1;
  while (index > 0 && position < session.tracks[index].start) index--;
  if (index !== selected) select(index);
  showTime(localTime());
}
function playState() {
  const playing = !audio.paused && !audio.ended;
  document.body.classList.toggle('playing', playing);
  find('play-icon').setAttribute('href', playing ? '#i-pause' : '#i-play');
  find('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  find('play').title = playing ? 'Pause' : 'Play';
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}
function renderRows() {
  const list = find('tracks');
  for (const [index, track] of session.tracks.entries()) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'track-row';
    button.setAttribute('aria-label', 'Play track ' + track.number + ', ' + track.title + ', ' + clock(Math.round(track.duration)));
    for (const [className,text] of [
      ['row-num', String(track.number).padStart(2, '0')], ['row-title', track.title],
      ['tape',clock(track.sourceStart)], ['len',clock(Math.round(track.duration))]
    ]) {
      const span = document.createElement('span');
      span.className = className;
      if (className === 'row-title') {
        const thumb = document.createElement('img');
        thumb.alt = ''; thumb.width = 42; thumb.height = 42;
        thumb.loading = 'lazy'; thumb.decoding = 'async';
        thumb.src = mediaUrl(track.cover.thumbnail);
        span.append(thumb, document.createTextNode(text));
      } else {
        span.textContent = text;
      }
      button.append(span);
    }
    button.addEventListener('click', () => {
      if (selected === index && !audio.paused) { audio.pause(); return; }
      if (selected === index && !audio.ended) playAudio();
      else jump(index);
    });
    li.append(button); list.append(li); rows.push(button);
  }
}
function showGate(message) {
  sleeve.alt = 'Great Gifts session cover. A glass record in refracted light.';
  sleeve.src = '/great-gifts/prism-record.webp';
  find('gate').textContent = message;
  find('gate').hidden = false;
}
async function openRoom() {
  const parts = linkParts();
  if (!parts) {
    showGate('Open the full listening link shared with the musicians to play this session.');
    return;
  }
  sessionKey = parts[1];
  mediaFolder = new URL('/great-gifts/audio/' + sessionKey + '/', location.origin);
  try {
    session = await readCatalog(sessionKey);
  } catch {
    showGate('This link did not unlock the session. Open the complete listening link shared with the musicians.');
    return;
  }
  const initial = openingTrack(parts[2]);
  const totalMins = Math.floor(session.duration / 60);
  find('summary').textContent = session.tracks.length + ' tracks  ·  ' + Math.floor(totalMins / 60) + ' hr ' + totalMins % 60 + ' min  ·  Stereo';
  renderRows();
  find('gate').hidden = true;
  find('transport').hidden = false;
  find('track-section').hidden = false;
  find('share').disabled = false;
  find('session-footer').hidden = false;
  find('download-full').href = mediaUrl(session.full, true);
  find('download-full').title = 'Full session · M4A · ' + Math.round(session.fullBytes / 1e6) + ' MB';
  select(initial);
  pendingSeek = session.tracks[initial].start;
  audio.src = mediaUrl(session.full);
  showTime(0);
}
sleeve.addEventListener('error', () => {
  if (sleeve.getAttribute('src') === '/great-gifts/prism-record.webp') return;
  sleeve.alt = 'Great Gifts session cover. A glass record in refracted light.';
  sleeve.src = '/great-gifts/prism-record.webp';
});
find('download-track').addEventListener('click', () => find('download-dialog').showModal());
find('download-dialog').addEventListener('click', event => {
  if (event.target === find('download-dialog')) find('download-dialog').close();
});
find('share').addEventListener('click', () => share());
find('track-share').addEventListener('click', () => share(selected));
find('play').addEventListener('click', toggle);
find('prev').addEventListener('click', previous);
find('next').addEventListener('click', next);
audio.addEventListener('loadedmetadata', () => { applySeek(); progress(); });
audio.addEventListener('timeupdate', progress);
audio.addEventListener('seeked', progress);
for (const event of ['play','playing','pause','ended']) audio.addEventListener(event, playState);
audio.addEventListener('error', showPlaybackRecovery);
seek.step = '0.1';
seek.addEventListener('input', () => { isScrubbing = true; showTime(Number(seek.value)); });
seek.addEventListener('change', () => {
  const track = session.tracks[selected];
  const time = Math.min(Number(seek.value), Math.max(0, track.duration - .04));
  seekTo(track.start + time); isScrubbing = false; showTime(time);
});
seek.addEventListener('pointercancel', () => { isScrubbing = false; progress(); });
seek.addEventListener('keydown', event => {
  if (!session || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const track = session.tracks[selected];
  const time = safeTime(localTime() + (event.key === 'ArrowRight' ? 5 : -5), Math.max(0,track.duration-.04));
  seekTo(track.start+time); showTime(time);
});
if (window.ResizeObserver) new ResizeObserver(() => { if (session) drawWave(localTime()/session.tracks[selected].duration); }).observe(wave);
else window.addEventListener('resize', progress);
if ('mediaSession' in navigator) {
  const actions = { play:playAudio, pause:() => audio.pause(), previoustrack:previous, nexttrack:next,
    seekto:detail => { if (session && Number.isFinite(detail.seekTime)) seekTo(detail.seekTime); } };
  for (const [action, fn] of Object.entries(actions)) {
    try { navigator.mediaSession.setActionHandler(action, fn); } catch { /* Optional on this device. */ }
  }
}
window.addEventListener('hashchange', () => {
  const nextRoom = linkParts();
  if (session && nextRoom && nextRoom[1] === sessionKey) {
    const index = openingTrack(nextRoom[2]);
    jump(index, !audio.paused);
  } else location.reload();
});
openRoom();
