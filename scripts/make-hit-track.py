# Synthesize an original 4-second hit track for "Sound as a ruler".
# Five hits at 0.50, 1.25, 1.75, 2.25 and 3.25 s (frames 13, 31, 43, 55, 79 at 24 fps).
import math, random, wave, struct, sys

RATE = 44100
LENGTH = 4.0
out = sys.argv[1]
samples = [0.0] * int(RATE * LENGTH)
random.seed(7)

def add(at, fn, dur):
    start = int(at * RATE)
    for i in range(int(dur * RATE)):
        if start + i < len(samples):
            samples[start + i] += fn(i / RATE)

def tok(t):  # woodblock: bright partials with a fast decay and a click
    env = math.exp(-t * 55)
    click = (random.random() * 2 - 1) * math.exp(-t * 900) * .5
    return env * (.55 * math.sin(2 * math.pi * 820 * t) + .25 * math.sin(2 * math.pi * 1640 * t)) + click

def thump(t):  # soft kick: falling pitch, slower decay
    freq = 55 + 110 * math.exp(-t * 30)
    phase = 2 * math.pi * (55 * t + 110 * (1 - math.exp(-t * 30)) / 30)
    return math.exp(-t * 14) * .9 * math.sin(phase) + (random.random() * 2 - 1) * math.exp(-t * 600) * .25

def clap(t):  # filtered-noise clap with three quick bursts
    burst = sum(math.exp(-max(0, t - d) * 180) * (t >= d) for d in (0, .011, .022))
    return (random.random() * 2 - 1) * burst * .45 * math.exp(-t * 18)

for at, sound, dur in [(.5, tok, .25), (1.25, thump, .45), (1.75, tok, .25), (2.25, clap, .35), (3.25, thump, .5)]:
    add(at, sound, dur)

peak = max(abs(s) for s in samples)
with wave.open(out, 'wb') as file:
    file.setnchannels(1)
    file.setsampwidth(2)
    file.setframerate(RATE)
    file.writeframes(b''.join(struct.pack('<h', int(s / peak * .89 * 32767)) for s in samples))
print('wrote', out)
