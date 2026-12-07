/* Fractalize hero: a fluted glass wave that folds onto itself, in the listening room's light.
   One WebGL2 fragment shader raymarches a logarithmic spiral sheet (self-similar, so every coil is the
   wave again, smaller) and lights it like the room's glass: thin-film iridescence, sunlit edges,
   rainbow caustics on a glossy floor, and light shafts from the upper left.
   window.FractalizeGlass.make(canvas, options) -> { frame(t), start(), stop(), resize(), set(k, v), ok } */
(function () {
  'use strict';

  const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uOff;      // where this tile sits in the whole picture (px), for tiled stills
uniform vec2 uFull;     // the whole picture's size (px)
uniform float uTime;
uniform vec4 uFrame;    // object centre x, y (0..1 of the picture, from bottom left), object height (share of picture height), quality 0..1
uniform float uGlow;    // extra light, 0..1 (the music, when it plays)
uniform float uFold;    // 0 = the wave, 1 = folded further (the 9D version)
uniform vec2 uJitter;   // sub-pixel offset this frame
uniform float uBlend;   // how much of this frame goes into the history (1 = all of it)
uniform sampler2D uHist;
out vec4 fragColor;

#define PI 3.14159265
#define TAU 6.28318531

const float K = 0.165;                  // log spiral: each turn in is about 1/2.8 the size of the one outside it
const float TH0 = -1.2;                 // where the sheet leaves the floor
const float HC = 0.932;                 // height of the spiral's centre, so the sheet meets the floor
const float CPHI = 0.98665;             // 1 / sqrt(1 + K^2)

float T;
float THN;
vec3 SUN;
vec3 GLOW;                               // where the room's light pours in from: the picture's upper left

float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

float rsOf(float th) { return exp(-K * (th - TH0)); }

float widthOf(float th) {
  float r = rsOf(th);
  float base = smoothstep(TH0, TH0 + 1.7, th);                 // pinched where it rises from the floor
  float lip = 1.0 + 0.055 * sin(th * 7.0 + T * 0.31);          // a scalloped, slowly moving lip
  return 0.78 * r * mix(0.2, 1.0, base) * lip;
}

// distance to the glass; g = (arm angle, position across the width -1..1, flute value)
float sdGlass(vec3 p, out vec3 g) {
  vec2 q = vec2(p.x, p.y - HC);
  float r = max(length(q), 1e-4);
  float a = atan(q.y, q.x);
  float n0 = floor(((TH0 - log(r) / K) - a) / TAU);
  float best = 1e9;
  g = vec3(0.0);
  for (int i = 0; i <= 1; i++) {
    float th = a + TAU * (n0 + float(i));
    float thc = clamp(th, TH0, THN);
    float rs = rsOf(thc);
    float across = th == thc ? (r - rs) * CPHI : length(q - rs * vec2(cos(thc), sin(thc)));
    float W = widthOf(thc);
    float u = clamp(p.z / max(W, 1e-4), -1.6, 1.6);
    float fl = sin(u * 4.5 * PI + 0.6 * sin(thc * 2.0 + T * 0.2));          // ridges that run along the coil
    float ac = across - 0.0055 * rs * fl * (1.0 - 0.35 * u * u);
    float tk = (0.016 * rs + 0.0018) * (1.0 + 0.34 * fl);                     // thinner as it coils in; each flute a lens
    float d = length(vec2(max(abs(p.z) - W, 0.0), ac)) - tk;
    if (d < best) { best = d; g = vec3(thc, u, fl); }
  }
  return best;
}

float sdOnly(vec3 p) { vec3 g; return sdGlass(p, g); }

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.0006;
  return normalize(e.xyy * sdOnly(p + e.xyy) + e.yyx * sdOnly(p + e.yyx) + e.yxy * sdOnly(p + e.yxy) + e.xxx * sdOnly(p + e.xxx));
}

// the ray's stretch inside the object's bounds
vec2 bounds(vec3 ro, vec3 rd) {
  vec3 c = vec3(0.12, 0.84, 0.0);
  float R = 1.18;
  vec3 oc = ro - c;
  float b = dot(oc, rd), cc = dot(oc, oc) - R * R, h = b * b - cc;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(max(-b - h, 0.0), -b + h);
}

// nearest glass surface along the ray, entering or leaving (|d|), within [t0, t1]
float march(vec3 ro, vec3 rd, float tmax, int steps, out vec3 g) {
  vec2 bb = bounds(ro, rd);
  g = vec3(0.0);
  if (bb.y < 0.0) return -1.0;
  float t = bb.x, t1 = min(bb.y, tmax);
  for (int i = 0; i < 200; i++) {
    if (i >= steps || t > t1) break;
    float d = abs(sdGlass(ro + rd * t, g));
    if (d < 0.00035 + 0.0004 * t) return t;
    t += max(d * 0.62, 0.0007);
  }
  return -1.0;
}

vec3 sky(vec3 rd) {
  float g = dot(rd, GLOW);
  float h = clamp(rd.y, 0.0, 1.0);
  vec3 lav = vec3(0.69, 0.61, 0.86), pink = vec3(0.965, 0.79, 0.86), peach = vec3(1.0, 0.885, 0.79), white = vec3(1.0, 0.965, 0.915);
  vec3 c = mix(lav, pink, smoothstep(-0.3, 0.45, g));
  c = mix(c, peach, smoothstep(0.35, 0.8, g));
  c = mix(c, white, smoothstep(0.72, 0.97, g));
  c = mix(c, c * vec3(0.95, 0.94, 1.0), 0.4 * smoothstep(0.2, 0.9, h) * (1.0 - smoothstep(0.4, 0.9, g)));
  c += vec3(1.0, 0.95, 0.88) * (0.35 * pow(max(g, 0.0), 12.0)) * (1.0 + 0.5 * uGlow);
  float s = max(dot(rd, SUN), 0.0);
  c += vec3(1.0, 0.94, 0.86) * 2.2 * pow(s, 900.0);                         // the sun itself, for glints through the glass
  return c;
}

vec3 film(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }

// what the glass mirrors: the backdrop above, the pale floor below
vec3 env(vec3 d) {
  if (d.y >= 0.0) return sky(d);
  return mix(vec3(0.87, 0.80, 0.90), sky(vec3(d.x, 0.02, d.z)), 0.35 + 0.65 * exp(8.0 * d.y));
}

vec3 shadeGlassCheap(vec3 p, vec3 rd, vec3 g) {
  vec3 n = calcNormal(p);
  if (dot(n, rd) > 0.0) n = -n;
  float c = clamp(-dot(rd, n), 0.0, 1.0);
  float F = 0.05 + 0.95 * pow(1.0 - c, 5.0);
  vec3 r = reflect(rd, n);
  vec3 f = film(1.1 * c + 0.24 * g.z + 0.09 * g.x);
  float amt = 0.08 + 0.48 * pow(0.5 + 0.5 * sin(1.7 * g.x + 2.6 * g.y), 3.0);     // the same restraint as the glass itself
  float s = max(dot(r, SUN), 0.0);
  return env(r) * mix(vec3(1.0), f, amt) * (0.35 + F) + vec3(1.0, 0.95, 0.9) * 3.0 * pow(s, 90.0);
}

vec3 floorBase(vec3 p) {
  vec3 base = vec3(0.86, 0.76, 0.895);
  float warm = exp(-0.3 * length(p.xz - vec2(-1.6, -1.2)));
  return mix(base, vec3(0.995, 0.865, 0.85), 0.5 * warm);
}

vec3 floorCheap(vec3 p, vec3 rd) {
  float dist = length(p.xz - vec2(0.1, 0.0));
  return mix(floorBase(p), sky(vec3(rd.x, 0.015, rd.z)) * vec3(0.96, 0.95, 0.99), smoothstep(2.4, 9.0, dist));
}

vec3 floorCol(vec3 p, vec3 rd, int steps) {
  vec3 col = mix(floorBase(p), sky(vec3(rd.x, -rd.y, rd.z)), 0.3);
  col *= 1.0 - 0.22 * exp(-max(sdOnly(p), 0.0) * 9.0);                  // the glass settles onto the floor
  // the glass between this point and the sun: a light shadow, and the light it focuses into rainbow lines
  vec3 g;
  float ts = march(p + vec3(0.0, 0.0015, 0.0), SUN, 6.0, steps, g);
  if (ts > 0.0) {
    float fade = (1.0 - smoothstep(0.2, 2.6, ts)) * smoothstep(1.0, 0.62, abs(g.y));
    float ph = g.y * 4.5 * PI;
    vec3 spread = vec3(-1.0, 0.0, 1.0) * (0.22 + 0.5 * ts);
    vec3 lines = pow(0.5 + 0.5 * cos(2.0 * ph + spread + T * 0.25 + 1.3 * g.z), vec3(24.0)) * 1.25;
    vec3 wash = film(0.6 * g.y + 0.12 * g.x + 0.04 * T);
    col *= mix(1.0, 0.8, fade);
    col += (lines * 0.95 + wash * 0.16) * fade * (1.0 + 0.8 * uGlow + 0.35 * uFold);
  }
  // the glass mirrored in the glossy floor
  vec3 rr = vec3(rd.x, -rd.y, rd.z);
  float fr = 0.08 + 0.55 * pow(1.0 - abs(rd.y), 5.0);      // a mirror mostly at grazing angles
  float tr = march(p + rr * 0.002, rr, 4.0, steps, g);
  if (tr > 0.0) col = mix(col, shadeGlassCheap(p + rr * tr, rr, g), fr * 0.62);
  // into the haze of the backdrop
  float dist = length(p.xz - vec2(0.1, 0.0));
  col = mix(col, sky(vec3(rd.x, 0.015, rd.z)), smoothstep(2.4, 9.0, dist));
  return col;
}

vec3 shafts(vec3 rd) {
  vec3 e1 = normalize(cross(GLOW, vec3(0.0, 1.0, 0.0)));
  vec3 e2 = cross(e1, GLOW);
  vec3 v = rd - GLOW * dot(rd, GLOW);
  float ang = atan(dot(v, e2), dot(v, e1));
  float n = 0.45 * sin(ang * 23.0 + T * 0.021) + 0.35 * sin(ang * 51.0 - T * 0.034 + 1.7) + 0.2 * sin(ang * 97.0 + 0.6);
  n = smoothstep(0.15, 0.95, 0.5 + 0.5 * n);
  float fall = pow(max(dot(rd, GLOW), 0.0), 3.0);
  return vec3(1.0, 0.94, 0.87) * n * fall;
}

vec3 tone(vec3 c) {
  vec3 k = max(c - 0.78, 0.0);
  return min(c, 0.78) + 0.22 * (1.0 - exp(-k / 0.22));
}

void main() {
  T = uTime;
  THN = TH0 + (2.2 + 0.55 * uFold) * TAU;
  SUN = normalize(vec3(-0.58, 0.64, -0.5) + vec3(0.03 * sin(T * 0.017), 0.02 * sin(T * 0.023), 0.0));
  bool hq = uFrame.w > 0.5;
  int steps = hq ? 160 : 96;
  int layers = hq ? 10 : 7;
  int fsteps = hq ? 90 : 48;

  vec2 px = gl_FragCoord.xy + uOff + uJitter;
  vec3 target = vec3(0.15, 0.74, 0.1);
  float yaw = -0.62 + 0.035 * sin(T * 0.043), pitch = 0.25 + 0.012 * sin(T * 0.031);
  float dist = 4.4;
  vec3 ro = target + dist * vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  vec3 fw = normalize(target - ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(rt, fw);
  GLOW = normalize(fw * 0.62 + up * 0.5 - rt * 0.62);
  vec2 uv = (px - uFrame.xy * uFull) / uFull.y;
  float f = dist * uFrame.z / 1.72;
  vec3 rd = normalize(fw * f + uv.x * rt + uv.y * up);

  vec3 col = vec3(0.0), thr = vec3(1.0);
  vec3 o = ro, d = rd, dR = rd, dB = rd;
  vec3 g;
  bool inside = false;
  float tin = 0.0;
  for (int L = 0; L < 10; L++) {
    if (L >= layers) break;
    float tf = (!inside && d.y < 0.0) ? -o.y / d.y : 1e9;
    float t = march(o, d, tf, steps, g);
    if (t < 0.0) break;
    vec3 p = o + d * t;
    if (inside) thr *= exp(-vec3(1.7, 2.8, 1.25) * t);          // a rose-lavender glass
    vec3 n = calcNormal(p);
    vec3 nf = dot(n, d) > 0.0 ? -n : n;
    float c = clamp(-dot(d, nf), 0.0, 1.0);
    vec3 tg = refract(d, nf, inside ? 1.45 : 1.0 / 1.45);
    bool tir = dot(tg, tg) < 0.5;
    float F = tir ? 1.0 : 0.04 + 0.96 * pow(1.0 - c, 5.0);
    vec3 r = reflect(d, nf);
    float amt = 0.08 + 0.22 * uFold + 0.48 * pow(0.5 + 0.5 * sin(1.7 * g.x + 2.6 * g.y + 0.11 * T), 3.0);   // iridescence comes and goes
    vec3 fl = film(1.15 * c + 0.24 * g.z + 0.085 * g.x + 0.03 * T);
    if (!inside) {
      vec3 refl = env(r) * mix(vec3(1.0), fl, amt);
      float s = max(dot(r, SUN), 0.0);
      vec3 spec = vec3(1.0, 0.95, 0.9) * (11.0 * pow(s, 420.0) + 1.4 * pow(s, 42.0)) * (1.0 + 0.7 * uGlow);
      float rim = pow(1.0 - c, 3.0) * (0.5 + 0.5 * max(dot(-d, SUN), 0.0));
      float glowR = pow(max(dot(r, GLOW), 0.0), 6.0);                          // the room's light caught along the flutes
      col += thr * (F * refl * 1.12 + spec * (0.3 + F) + rim * mix(vec3(1.0, 0.93, 0.97), fl, 0.45) * 0.3 + glowR * F * 1.6 * vec3(1.0, 0.96, 0.92));
    } else {
      col += thr * F * 0.18 * env(r) * mix(vec3(1.0), fl, amt);
    }
    if (tir) {
      d = r; dR = reflect(dR, nf); dB = reflect(dB, nf);
      thr *= 0.86;
    } else {
      thr *= (1.0 - F) * mix(vec3(1.0), fl, 0.05) * (inside ? vec3(0.993, 0.985, 0.99) : vec3(1.0));
      vec3 tr = refract(dR, nf, inside ? 1.428 : 1.0 / 1.428);
      vec3 tb = refract(dB, nf, inside ? 1.482 : 1.0 / 1.482);
      dR = dot(tr, tr) > 0.5 ? tr : reflect(dR, nf);
      dB = dot(tb, tb) > 0.5 ? tb : reflect(dB, nf);
      d = tg;
      inside = !inside;
    }
    o = p + d * 0.0015;
  }
  vec3 fp = o + d * (-o.y / min(d.y, -1e-4));
  vec3 bg = d.y < 0.0 ? floorCol(fp, d, fsteps) : sky(d);
  if (thr.g < 0.999) {                                     // light that went through glass: red and blue part ways
    vec3 cG = d.y < 0.0 ? floorCheap(fp, d) : sky(d);
    vec3 cR = dR.y < 0.0 ? floorCheap(o + dR * (-o.y / min(dR.y, -1e-4)), dR) : sky(dR);
    vec3 cB = dB.y < 0.0 ? floorCheap(o + dB * (-o.y / min(dB.y, -1e-4)), dB) : sky(dB);
    bg += vec3(cR.r - cG.r, 0.0, cB.b - cG.b);
  }
  col += thr * bg;
  col += shafts(rd) * (0.22 + 0.12 * uGlow) * (0.6 + 0.4 * smoothstep(-0.1, 0.4, rd.y));

  // motes of light drifting in the sun
  vec2 cell = floor(px / 34.0);
  float h = hash12(cell + 7.0);
  vec2 mp = (cell + vec2(hash12(cell + 1.3), hash12(cell + 2.9))) * 34.0;
  float tw = pow(0.5 + 0.5 * sin(T * (0.6 + h) + h * 40.0), 18.0);
  float lit = pow(max(dot(rd, GLOW), 0.0), 1.5);
  col += vec3(1.0, 0.95, 0.9) * step(0.86, h) * tw * lit * exp(-dot(px - mp, px - mp) / 3.0) * 0.9;

  col = tone(col);
  vec2 q = px / uFull;
  col *= 0.97 + 0.03 * smoothstep(1.2, 0.3, length(q - vec2(0.55, 0.55)));
  vec3 prev = texelFetch(uHist, ivec2(gl_FragCoord.xy), 0).rgb;
  fragColor = vec4(mix(prev, col, uBlend), 1.0);
}`;

  // shows the accumulated picture, with a little grain so the gradients never band
  const BLIT = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uTime;
out vec4 fragColor;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec3 c = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0).rgb;
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * (2.2 / 255.0);
  fragColor = vec4(c, 1.0);
}`;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error(log);
    }
    return s;
  }

  function make(canvas, options) {
    const dpr0 = Math.min(window.devicePixelRatio || 1, 2);
    const opt = Object.assign({ frame: [0.665, 0.47, 0.96, 0], scale: Math.min(0.8, Math.max(0.3, 0.95 / dpr0)), minScale: 0.3, maxScale: 0.8, interval: 1000 / 30, accumulate: true, blend: 0.22,
      adapt: true, preserve: false, onSlow: null }, options || {});
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: !!opt.preserve, powerPreference: 'high-performance' });
    const api = { ok: false, error: null };
    if (!gl) { api.error = 'no webgl2'; return api; }
    const link = frag => {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
      gl.bindAttribLocation(p, 0, 'aPos');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    };
    let prog, blit;
    try { prog = link(FRAG); blit = link(BLIT); } catch (e) { api.error = String(e.message || e); return api; }
    const half = !!gl.getExtension('EXT_color_buffer_float');
    const blank = gl.createTexture();                       // stands in for the history when there is none
    gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const hist = [];
    let histW = 0, histH = 0, cur = 0, fresh = true, n = 0;
    function targets(W, H) {
      if (W === histW && H === histH) return;
      hist.forEach(h => { gl.deleteTexture(h.tex); gl.deleteFramebuffer(h.fbo); });
      hist.length = 0;
      for (let i = 0; i < 2; i++) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        hist.push({ tex, fbo });
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      histW = W; histH = H; fresh = true;
    }
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uRes', 'uOff', 'uFull', 'uTime', 'uFrame', 'uGlow', 'uFold', 'uJitter', 'uBlend', 'uHist'].forEach(k => { U[k] = gl.getUniformLocation(prog, k); });
    const B = { uTex: gl.getUniformLocation(blit, 'uTex'), uTime: gl.getUniformLocation(blit, 'uTime') };
    const state = { glow: 0, fold: 0, to: { glow: 0, fold: 0 }, frame: opt.frame.slice(), scale: opt.scale,
      raf: 0, running: false, t0: performance.now(), last: 0, times: [], good: 0, floor: 0 };

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.round(r.width * dpr * state.scale));
      const h = Math.max(2, Math.round(r.height * dpr * state.scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      fresh = true;
    }

    // one frame at time t (seconds). Live frames are jittered and blended into a history buffer (temporal
    // antialiasing); tile = { x, y, full: [w, h] } draws part of a larger still straight to the canvas.
    function frame(t, tile) {
      const W = canvas.width, H = canvas.height;
      const live = !tile && opt.accumulate;
      gl.useProgram(prog);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform2f(U.uOff, tile ? tile.x : 0, tile ? tile.y : 0);
      gl.uniform2f(U.uFull, tile ? tile.full[0] : W, tile ? tile.full[1] : H);
      gl.uniform1f(U.uTime, t);
      gl.uniform4f(U.uFrame, state.frame[0], state.frame[1], state.frame[2], state.frame[3]);
      gl.uniform1f(U.uGlow, state.glow);
      gl.uniform1f(U.uFold, state.fold);
      gl.uniform1i(U.uHist, 0);
      gl.activeTexture(gl.TEXTURE0);
      if (!live) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, blank);
        gl.uniform2f(U.uJitter, 0, 0);
        gl.uniform1f(U.uBlend, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return;
      }
      targets(W, H);
      const src = hist[cur], dst = hist[1 - cur];
      n = (n % 16) + 1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.bindTexture(gl.TEXTURE_2D, fresh ? blank : src.tex);
      gl.uniform2f(U.uJitter, halton(n, 2) - 0.5, halton(n, 3) - 0.5);
      gl.uniform1f(U.uBlend, fresh ? 1 : opt.blend);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(blit);
      gl.bindTexture(gl.TEXTURE_2D, dst.tex);
      gl.uniform1i(B.uTex, 0);
      gl.uniform1f(B.uTime, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cur = 1 - cur;
      fresh = false;
    }

    function adapt(dt) {                                  // hold ~30 fps by trading resolution
      state.times.push(dt);
      if (state.times.length < 20) return true;
      const ms = state.times.sort((a, b) => a - b)[10];
      state.times = [];
      if (ms > opt.interval * 1.25) {
        state.good = 0;
        if (state.scale <= opt.minScale + 1e-3) {
          if (++state.floor >= 3 && opt.onSlow) { api.stop(); opt.onSlow(); return false; }
        } else { state.scale = Math.max(opt.minScale, state.scale * 0.84); resize(); }
      } else if (ms < opt.interval * 1.08) {
        state.floor = 0;
        if (++state.good >= 2 && state.scale < opt.maxScale) { state.good = 0; state.scale = Math.min(opt.maxScale, state.scale * 1.1); resize(); }
      }
      return true;
    }

    function loop(now) {
      if (!state.running) return;
      state.raf = requestAnimationFrame(loop);
      if (state.last && now - state.last < opt.interval - 2) return;
      if (state.last && opt.adapt && !adapt(now - state.last)) return;
      const k = state.last ? Math.min(1, (now - state.last) / 1000) : 1;
      state.glow += (state.to.glow - state.glow) * Math.min(1, k * 6);      // follow the music quickly
      state.fold += (state.to.fold - state.fold) * Math.min(1, k * 0.9);    // fold and unfold slowly
      state.last = now;
      frame((now - state.t0) / 1000);
    }

    api.ok = true;
    api.gl = gl;
    api.frame = frame;
    api.resize = resize;
    api.start = function () { if (state.running) return; state.running = true; state.last = 0; state.times = []; state.raf = requestAnimationFrame(loop); };
    api.stop = function () { state.running = false; cancelAnimationFrame(state.raf); };
    api.running = () => state.running;
    api.now = () => (performance.now() - state.t0) / 1000;
    api.set = function (k, v) {
      if (k === 'frame') { state.frame = v.slice(); fresh = true; }
      else if (k === 'glow' || k === 'fold') { state.to[k] = v; if (!state.running) state[k] = v; }
      else state[k] = v;
    };
    api.state = state;
    resize();
    return api;
  }

  window.FractalizeGlass = { make };
})();
