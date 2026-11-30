# v04 sound: narration (+lead), a synthesized ambient score (D minor drone → tension swell at the flash → D major at
# dawn), desert wind, heartbeat, footsteps on sand, camera-flash whine+pop, distant engine, whoosh, memory chime.
import json, subprocess, sys
import numpy as np

SR = 48000
T = json.load(open("out/lut/times.json"))
DUR = T["total"]
N = int(DUR * SR)
rng = np.random.default_rng(7)

def load(path, gain_db=0.0):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy() * 10 ** (gain_db / 20)

def put(buf, x, t, gain_db=0.0):
    i = int(t * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i] * 10 ** (gain_db / 20)
    buf[i : i + len(x)] += x

def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    from scipy.signal import lfilter
    return lfilter([1 - a], [1, -a], x)

def env_ramp(n, a, d):
    e = np.ones(n)
    a, d = int(a * SR), int(d * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if d: e[-d:] *= np.linspace(1, 0, d)
    return e

t = np.arange(N) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ── score: slow pad chords, each a stack of detuned sines with a soft attack
music = np.zeros(N)
def chord(notes, t0, t1, amp=0.05):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
    tt = np.arange(i1 - i0) / SR
    s = np.zeros(i1 - i0)
    for m in notes:
        for det in (-0.12, 0.0, 0.11):
            f = hz(m + det / 12 * 0)  * (1 + det * 0.004)
            s += np.sin(2 * np.pi * f * tt + rng.random() * 6) * (0.6 if m < 50 else 0.35)
    s *= env_ramp(len(s), 1.6, 1.8) * amp
    music[i0:i1] += s
# D minor world until the night; tension (Bb, Gm, A sus) toward the flash; D major at dawn
plan = [
    ([38, 50, 57, 62, 65], 0.0, 12.5), ([34, 50, 58, 62, 65], 11.5, 24.5), ([36, 48, 55, 60, 64], 23.5, 32.5),
    ([33, 45, 57, 60, 64], 31.5, 40.5), ([41, 53, 57, 60, 65], 39.5, 48.5), ([38, 50, 57, 62, 65], 47.5, 57.0),
    ([34, 46, 53, 58, 62], 56.0, 64.0), ([31, 43, 55, 58, 62], 63.0, T["flashes"][0]),
    ([33, 45, 57, 62, 64], T["flashes"][0] - 0.3, T["lights"][0] + 0.5), ([38, 50, 57, 62, 66], T["lights"][0], 84.5),
    ([43, 55, 59, 62, 67], 83.5, 89.0), ([38, 50, 57, 62, 66, 69], 88.0, DUR),
]
for notes, a, b in plan:
    chord(notes, a, b + 0.8)
music = lp(music, 1400)
# tension pulse (low heartbeat-like synth) from the idea to the flash
for k, tb in enumerate(np.arange(T["idea"], T["flashes"][-1], 0.75)):
    n = int(0.35 * SR); tt = np.arange(n) / SR
    put(music, np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 9) * 0.18 * (0.5 + 0.5 * k / 8), tb)
music *= np.clip(0.75 + 0.25 * np.sin(t * 0.35), 0, 1)

# ── wind: brown noise, gusting; daytime hot and dry, night thinner, silent around the lesson's end
wn = np.cumsum(rng.standard_normal(N)); wn = wn - lp(wn, 0.5); wn /= np.abs(wn).max() + 1e-9
wind = lp(wn, 700) * (0.5 + 0.5 * np.sin(t * 0.23 + 1) * np.sin(t * 0.071))
wgain = np.interp(t, [0, 2, T["sokoot"] - 0.5, T["sokoot"], T["sokoot"] + 2.5, T["night"], T["night"] + 1, T["saved"], T["end"], DUR], [0.5, 0.7, 0.7, 0.1, 0.65, 0.65, 0.35, 0.45, 0.3, 0.0])
wind *= wgain * 0.9

sfx = np.zeros(N)
lib = "public/sfx-lib/"
whoosh = load(lib + "whoosh.wav"); put(sfx, whoosh, T["whip"] - 0.15, -8)
thud = load(lib + "thud.wav")
put(sfx, thud, T["rahm"], -10); put(sfx, thud, T["nabood"], -8)
chime = load(lib + "chime.wav"); put(sfx, chime, T["mem"] + 0.2, -14)
# heartbeat during the sweat beat and before the last sip
for tb in list(np.arange(T["sweat"][0], T["sweat"][1], 0.82)) + list(np.arange(T["sip"] - 1.0, T["idea"] + 2.5, 0.9)):
    put(sfx, thud, tb, -22); put(sfx, thud, tb + 0.22, -26)
# footsteps on sand (Kenney snow crunch, low-passed)
steps = [load(f"public/kenney/impact/footstep_snow_00{i}.ogg") for i in range(5)]
for a, b, g in [(T["walk"][0] + 0.3, T["walk"][1], -15), (T["nightwalk"][0] + 0.2, T["nightwalk"][1] + 0.5, -17)]:
    for k, ts in enumerate(np.arange(a, b, 0.52)):
        put(sfx, lp(steps[k % 5], 2500), ts, g + rng.uniform(-2, 1))
# camera flash: charging whine + pop on each flash
for f in T["flashes"]:
    n = int(0.45 * SR); tt = np.arange(n) / SR
    whine = np.sin(2 * np.pi * np.cumsum(np.linspace(2200, 5200, n)) / SR) * (tt / 0.45) ** 2 * 0.05
    put(sfx, whine, f - 0.45)
    n = int(0.12 * SR); tt = np.arange(n) / SR
    pop = (rng.standard_normal(n) * np.exp(-tt * 60) + np.sin(2 * np.pi * 180 * tt) * np.exp(-tt * 30)) * 0.5
    put(sfx, pop, f, -6)
riser = load(lib + "riser.wav"); put(sfx, riser, T["flashes"][0] - len(riser) / SR, -16)
# distant engine: low rumble that grows as the headlights come
a, b = T["lights"][0] - 0.3, T["saved"] + 0.8
n = int((b - a) * SR); tt = np.arange(n) / SR
eng = lp(rng.standard_normal(n), 140) * 6 + np.sin(2 * np.pi * 46 * tt + np.sin(2 * np.pi * 6 * tt)) * 0.3
eng *= (tt / tt[-1]) ** 1.6 * 0.1 * env_ramp(n, 0.5, 0.8)
put(sfx, eng, a)

# ── narration
vo = load(sys.argv[1])
voice = np.zeros(N); put(voice, vo, T["lead"])

# duck music+wind under the voice (−5 dB while speaking, smoothed)
from scipy.ndimage import uniform_filter1d
envv = uniform_filter1d(np.abs(voice), int(0.25 * SR))
duck = 1 - 0.55 * np.clip(envv / (envv.max() * 0.15), 0, 1)
duck = uniform_filter1d(duck, int(0.3 * SR))

bed = music * 0.3 + wind * 0.08
mix = voice * 1.0 + bed * duck + sfx * 0.42
pk = np.abs(mix).max() / 0.9
mix /= pk
np.save("out/lut/stem_voice.npy", (voice/pk).astype(np.float32)); np.save("out/lut/stem_rest.npy", ((bed*duck+sfx*0.42)/pk).astype(np.float32))
stereo = np.stack([mix, mix], 1).astype(np.float32)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), sys.argv[2]], input=stereo.tobytes())
# a voice-free check of the bed level
print("done", sys.argv[2])
