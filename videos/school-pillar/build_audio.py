# v06 sound: the 12 voice lines on the timeline + a synthesized "sneaky" comedy score (pizzicato bass + celesta
# motif, a hard stop on the class freeze, a suspense drone with clock ticks and heartbeat while the teacher walks,
# a sting on «آرین.», a sad-trombone «wah wah wah» at the board, a light outro) + effects (chalk, record scratch,
# whoosh, boing, thud, crawl shuffles, footsteps, sneaker squeak).
# Usage: python3 -I build_audio.py <vo_dir> <timeline.json> <out.wav>
import json, subprocess, sys
import numpy as np
from scipy.signal import lfilter

SR = 48000
vo_dir, tl_path, out = sys.argv[1:4]
TL = json.load(open(tl_path))
AT, B = TL["AT"], TL["B"]
DUR = B["total"]
N = int(DUR * SR)
rng = np.random.default_rng(3)
t_all = np.arange(N) / SR

def load(path):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def put(buf, x, t, g_db=0.0):
    i = int(t * SR)
    if i < 0 or i >= len(buf): return
    x = x[: len(buf) - i] * 10 ** (g_db / 20)
    buf[i : i + len(x)] += x

def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    return lfilter([1 - a], [1, -a], x)

def hp(x, fc):
    return x - lp(x, fc)

def env(n, a, d, sustain=1.0):
    e = np.ones(n) * sustain
    ai, di = int(a * SR), int(d * SR)
    if ai: e[:ai] = np.linspace(0, sustain, ai)
    e[-di:] *= np.linspace(1, 0, di) if di else 1
    return e

hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def tone(f, dur, kind="sine", decay=6.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    ph = 2 * np.pi * f * tt
    if kind == "pluck": s = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    elif kind == "bell": s = np.sin(ph) + 0.5 * np.sin(2.76 * ph) * np.exp(-tt * 8) + 0.25 * np.sin(5.4 * ph) * np.exp(-tt * 14)
    elif kind == "brass": s = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 9))
    else: s = np.sin(ph)
    return s * np.exp(-tt * decay)

music = np.zeros(N)
# ── sneaky pizzicato (C minor walk), 120 bpm, in the comedy sections; stops on the freeze, back for the plans
BEAT = 0.5
bass = [48, 51, 53, 54, 55, 54, 53, 51]
mel = [72, None, 75, None, 74, 72, None, 70, 72, None, None, 67, 68, None, 70, None]
def sneaky(a, b, vol=1.0):
    k = 0
    tt = a
    while tt < b - 0.05:
        put(music, tone(hz(bass[k % 8] - 12), 0.35, "pluck", 9) * 0.32 * vol, tt)
        m = mel[k % len(mel)]
        if m is not None: put(music, tone(hz(m), 0.6, "bell", 5) * 0.11 * vol, tt + 0.25)
        if k % 2: put(music, lp(rng.standard_normal(int(0.04 * SR)), 5000) * np.exp(-np.arange(int(0.04 * SR)) / SR * 90) * 0.05 * vol, tt)
        tt += BEAT; k += 1
sneaky(0.0, B["freeze"])
sneaky(AT["n2"] - 0.25, B["walk0"])
# ── suspense: low drone + clock ticks + heartbeat while the teacher walks, up to the sting
a, b = B["walk0"], AT["s3"]
n = int((b - a + 0.6) * SR); tt = np.arange(n) / SR
drone = (np.sin(2 * np.pi * hz(36) * tt) + 0.5 * np.sin(2 * np.pi * hz(43) * tt * 1.003)) * np.minimum(1, tt / 1.2) * 0.16
put(music, drone * env(n, 0.01, 0.4), a)
for k, x in enumerate(np.arange(a, b, 0.5)):
    put(music, hp(rng.standard_normal(int(0.02 * SR)), 2500) * 0.12 * (0.6 if k % 2 else 1), x)
    if k % 2 == 0: put(music, tone(55, 0.18, "sine", 18) * 0.35, x + 0.05); put(music, tone(52, 0.15, "sine", 20) * 0.25, x + 0.25)
# sting on «آرین.»: low brass hit + cymbal swell
put(music, (tone(hz(36), 1.6, "brass", 2.2) + tone(hz(43), 1.6, "brass", 2.2)) * 0.12, AT["s3"] - 0.05)
sw = hp(rng.standard_normal(int(1.2 * SR)), 4000) * np.linspace(0, 1, int(1.2 * SR)) ** 2 * 0.08
put(music, sw, AT["s3"] - 1.25)
# tiptoe plucks under «از کجا فهمیدین» → «ستون که کتونی…» (very light)
for k, x in enumerate(np.arange(AT["r2"], B["board"], 0.25)):
    put(music, tone(hz([67, 70, 72, 70][k % 4]), 0.2, "pluck", 14) * 0.06, x)
# sad trombone at the board: wah wah wah waaah
for k, (m, d) in enumerate([(58, 0.45), (57, 0.45), (56, 0.45), (55, 1.4)]):
    x = B["board"] + 0.1 + k * 0.5
    nn = int(d * SR); tt = np.arange(nn) / SR
    vib = 1 + (0.012 * np.sin(2 * np.pi * 6 * tt) if k == 3 else 0)
    ph = 2 * np.pi * np.cumsum(hz(m - 12) * vib) / SR
    s = sum(np.sin(j * ph) / j for j in range(1, 10)) * env(nn, 0.04, 0.2)
    put(music, lp(s, 1800) * 0.1, x)
# light outro under the narrator's moral
sneaky(B["board"] + 2.6, DUR, vol=0.55)
music *= env(N, 0.01, 1.2)

sfx = np.zeros(N)
lib = "public/sfx-lib/"
# chalk scribbles while the teacher writes
for x in np.arange(0.4, B["turn"] - 0.3, 0.7):
    nn = int(0.35 * SR); s = hp(rng.standard_normal(nn), 3000) * (0.5 + 0.5 * np.sin(np.arange(nn) / SR * 2 * np.pi * 14)) * env(nn, 0.02, 0.1)
    put(sfx, s * 0.06, x + rng.uniform(0, 0.2))
# record scratch on the freeze
nn = int(0.35 * SR); tt = np.arange(nn) / SR
scratch = hp(rng.standard_normal(nn), 800) * np.sin(2 * np.pi * (40 - 90 * tt) * tt) * env(nn, 0.0, 0.1)
put(sfx, scratch * 0.35, B["freeze"])
put(sfx, load(lib + "whoosh.wav") * 0.5, B["book"] - 0.15)
# boing when Bardia jumps up
nn = int(0.6 * SR); tt = np.arange(nn) / SR
f = 180 + 520 * tt * np.exp(-tt * 2) ; boing = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.15 * np.sin(2 * np.pi * 18 * tt))) / SR) * np.exp(-tt * 5)
put(sfx, boing * 0.25, B["stand"] + 0.1)
put(sfx, load(lib + "thud.wav") * 0.6, B["dive"] + 0.35)
# crawl shuffles
for x in np.arange(B["crawl0"], B["crawl1"], 0.35):
    nn = int(0.12 * SR); put(sfx, lp(rng.standard_normal(nn), 1500) * env(nn, 0.01, 0.08) * 0.09, x)
# teacher's footsteps (slow)
steps = [load(f"public/kenney/impact/footstep_concrete_00{i}.ogg") for i in range(5)]
for k, x in enumerate(np.arange(B["walk0"] + 0.1, B["walk1"], 0.75)):
    put(sfx, steps[k % 5] * 0.5, x)
# sneaker squeak on the reveal
nn = int(0.25 * SR); tt = np.arange(nn) / SR
sq = np.sin(2 * np.pi * np.cumsum(1400 + 900 * np.sin(2 * np.pi * 9 * tt)) / SR) * env(nn, 0.01, 0.1)
put(sfx, sq * 0.06, B["reveal"] + 0.05)
put(sfx, load(lib + "pop.wav") * 0.3, B["board"] + 2.5)

voice = np.zeros(N)
for k, a0 in AT.items():
    put(voice, load(f"{vo_dir}/v-{k}.wav"), a0, {"r1": 4.0}.get(k, 0.0))  # the whisper needs a lift

# duck the score under speech
from scipy.ndimage import uniform_filter1d
ev = uniform_filter1d(np.abs(voice), int(0.2 * SR))
duck = 1 - 0.75 * np.clip(ev / (np.percentile(ev[ev > 0], 90) * 0.3 + 1e-9), 0, 1)
duck = uniform_filter1d(duck, int(0.25 * SR))
bed = music * duck + sfx
mix = voice + bed * 0.26
pk = np.abs(mix).max() / 0.9
np.save(out + ".voice.npy", (voice / pk).astype(np.float32)); np.save(out + ".bed.npy", (bed * 0.26 / pk).astype(np.float32))
mix /= pk
st = np.stack([mix, mix], 1).astype(np.float32)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), out], input=st.tobytes())
print("ok", out, round(DUR, 2))
