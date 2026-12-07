"""Builds the Fractalize page's demos: matching excerpts of each original and its 9D version, and demos.json.

    python3 scripts/make-fractalize-demos.py WORK

WORK holds each demo's source (src/<file>), its full 9D render and time map, made with fractalize 0.4.1 or later:

    fractalize src/<file> "<id> 9D.wav" --map <id>.map.json

The whole piece is rendered so fractalize hears all of it; the excerpt is then cut from both versions at the same
musical moments (the map says where each one landed), levelled to a common loudness with the same gain on both,
and encoded. Writes jams/fractalize/audio/<id>.mp3 and <id>-9d.mp3, and jams/fractalize/demos.json.
Needs numpy and ffmpeg.
"""
import json
import os
import re
import subprocess
import sys

import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_AUDIO = os.path.join(ROOT, "jams", "fractalize", "audio")
OUT_JSON = os.path.join(ROOT, "jams", "fractalize", "demos.json")
LOUDNESS = -18.0          # LUFS for every demo, so switching demos doesn't jump in level; classical peaks allow this
PEAK = -1.0               # dBFS ceiling after levelling, across both versions

# Excerpt windows are in seconds of the original; each edge is moved to the nearest stretch fractalize left
# untouched, so both versions cut at exactly the same moment.
DEMOS = [
    dict(id="everflowing", src="everflowing.mp3", start=0.0, end=112.0, title="Everflowing", artist="Hanna Leigh",
         kind="Song", credit=["Hanna Leigh. Shared with her permission; all rights stay with her. ",
                              {"text": "Hear and buy it on Bandcamp", "href": "https://hannaleigh.bandcamp.com/track/everflowing"}]),
    dict(id="morning", src="grieg-morning.flac", start=0.0, end=None, title="Morning", artist="Edvard Grieg",
         kind="Orchestra", credit=["Grieg, from Peer Gynt. Czech National Symphony Orchestra, from ",
                                   {"text": "Musopen's public-domain recordings", "href": "https://archive.org/details/musopen-lossless-dvd-flac"}, "."]),
    dict(id="aria", src="bach-aria.flac", start=0.0, end=112.0, title="Aria", artist="J.S. Bach",
         kind="Piano", credit=["Bach, from the Goldberg Variations. Kimiko Ishizaka, from ",
                               {"text": "The Open Goldberg Variations", "href": "https://archive.org/details/OpenGoldbergVariations"},
                               ", dedicated to the public domain."]),
    dict(id="lento", src="dvorak-lento.flac", start=0.0, end=104.0, title="Lento", artist="Antonín Dvořák",
         kind="String quartet", credit=["Dvořák, from the “American” Quartet. Musopen String Quartet, from ",
                                        {"text": "Musopen's public-domain recordings", "href": "https://archive.org/details/musopen-lossless-dvd-flac"}, "."]),
    dict(id="night-owl", src="night-owl.mp3", start=0.0, end=None, title="Night Owl", artist="Broke For Free",
         kind="Downtempo", credit=[{"text": "Night Owl", "href": "https://freemusicarchive.org/music/Broke_For_Free/Directionless_EP/Broke_For_Free_-_Directionless_EP_-_01_Night_Owl/"},
                                   " by Broke For Free, licensed ", {"text": "CC BY 3.0", "href": "https://creativecommons.org/licenses/by/3.0/"},
                                   ". Played in full, and as a 9D version made with fractalize under the same license."]),
]


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()


def loudness(x):
    p = subprocess.run(["ffmpeg", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                        "-af", "ebur128", "-f", "null", "-"], input=x.T.astype(np.float32).tobytes(), capture_output=True)
    found = re.findall(r"I:\s+(-?[\d.]+) LUFS", p.stderr.decode())
    return float(found[-1])


def encode(x, path, title, artist):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-c:a", "libmp3lame", "-q:a", "2", "-metadata", "title=" + title, "-metadata", "artist=" + artist, path],
                   input=x.T.astype(np.float32).tobytes(), check=True)


def peaks(x, n=360):
    a = np.abs(x).max(axis=0)
    edges = np.linspace(0, len(a), n + 1).astype(int)
    v = np.array([a[i:j].max() if j > i else 0 for i, j in zip(edges[:-1], edges[1:])])
    return [int(round(100 * p / (v.max() or 1))) for p in v]


def fade(x, start, length, rising):
    n = int(length * SR)
    i0, i1 = int(start * SR), int(start * SR) + n
    ramp = np.linspace(0, 1, n, dtype=np.float32) if rising else np.linspace(1, 0, n, dtype=np.float32)
    ramp = ramp * ramp * (3 - 2 * ramp)
    x[:, i0:i1] *= ramp[:max(0, min(n, x.shape[1] - i0))]
    if not rising:
        x[:, i1:] = 0
    return x


def build(work, d):
    src = decode(os.path.join(work, "src", d["src"]))
    nine = decode(os.path.join(work, d["id"] + " 9D.wav"))
    m = json.load(open(os.path.join(work, d["id"] + ".map.json")))
    knots = np.array(m["knots"])
    stretches = list(zip(knots[::2], knots[1::2]))              # untouched stretches: (start, end) pairs of knots

    def snap(t):                                                # nearest moment fractalize left untouched
        best = None
        for a, b in stretches:
            c = min(max(t, a[0]), b[0])
            if best is None or abs(c - t) < abs(best - t):
                best = c
        return best

    def where(t):                                               # song time -> 9D time
        for a, b in stretches:
            if a[0] <= t <= b[0]:
                return t + (a[1] - a[0])
        return float(np.interp(t, knots[:, 0], knots[:, 1]))

    song = src.shape[1] / SR
    whole = d["end"] is None                                    # to the very end, slowed final bars and ring-out included
    s0 = snap(d["start"])
    s1 = song if whole else snap(min(d["end"], song))
    n0, n1 = where(s0), where(s1)
    last = whole or s1 >= song - 0.05
    orig = src[:, int(s0 * SR):int(s1 * SR)].copy()
    ninth = nine[:, int(n0 * SR):(nine.shape[1] if last else int((n1 + 2.5) * SR))].copy()
    if s0 > 0.05:
        fade(orig, 0, 0.25, True)
        fade(ninth, 0, 0.25, True)
    if not last:
        fade(orig, orig.shape[1] / SR - 2.0, 2.0, False)
        tail = where(s1 - 2.0) - n0
        fade(ninth, tail, ninth.shape[1] / SR - tail, False)
    gain = LOUDNESS - loudness(orig)                            # one gain for both versions keeps the A/B fair
    top = 20 * np.log10(max(np.abs(orig).max(), np.abs(ninth).max()) + 1e-9)
    gain = min(gain, PEAK - top)
    g = np.float32(10 ** (gain / 20))
    orig *= g
    ninth *= g
    encode(orig, os.path.join(OUT_AUDIO, d["id"] + ".mp3"), d["title"] + " (excerpt)", d["artist"])
    encode(ninth, os.path.join(OUT_AUDIO, d["id"] + "-9d.mp3"), d["title"] + " (9D excerpt)", d["artist"] + ", fractalize")
    inner = [[round(i - s0, 3), round(o - n0, 3)] for i, o in knots if s0 < i < s1]
    tmap = [[0.0, 0.0]] + inner + ([] if whole else [[round(s1 - s0, 3), round(n1 - n0, 3)]])
    print(f"{d['id']:12} song {s0:6.1f}-{s1:6.1f}s  9D {n0:6.1f}-{n1:6.1f}s  gain {gain:+5.1f} dB  "
          f"original {orig.shape[1] / SR:5.1f}s  9D {ninth.shape[1] / SR:5.1f}s")
    return {"id": d["id"], "title": d["title"], "artist": d["artist"], "kind": d["kind"], "credit": d["credit"],
            "original": {"src": f"/jams/fractalize/audio/{d['id']}.mp3", "duration": round(orig.shape[1] / SR, 3), "peaks": peaks(orig)},
            "ninth": {"src": f"/jams/fractalize/audio/{d['id']}-9d.mp3", "duration": round(ninth.shape[1] / SR, 3), "peaks": peaks(ninth)},
            "map": tmap}


if __name__ == "__main__":
    work = sys.argv[1]
    only = set(sys.argv[2:])
    os.makedirs(OUT_AUDIO, exist_ok=True)
    out = {"demos": []}
    if only and os.path.exists(OUT_JSON):
        out = json.load(open(OUT_JSON))
    done = {d["id"]: d for d in out["demos"]}
    for d in DEMOS:
        if not only or d["id"] in only:
            done[d["id"]] = build(work, d)
    out["demos"] = [done[d["id"]] for d in DEMOS if d["id"] in done]
    with open(OUT_JSON, "w") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT_JSON)
