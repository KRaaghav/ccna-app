#!/usr/bin/env python3
"""Composes Uplink's two background pieces. Both are original: every note is below.

  python3 scripts/make-music.py      (needs numpy, and afconvert, which macs have)

day    "Platform"      D major, slow and open, for studying
night  "Last train"    A minor, sparse and moody, for the Quiet car and Breathe
"""
import subprocess, tempfile, wave
from pathlib import Path
import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'sounds'
rng = np.random.default_rng(11)
NAMES = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}


def hz(note):
    return 440 * 2 ** ((NAMES[note[:-1]] + 12 * (int(note[-1]) + 1) - 69) / 12)


def keys(f, secs, vel, soft):
    """A felt-damped electric piano: a few partials that die away at different speeds."""
    t = np.arange(int(SR * secs)) / SR
    y = np.zeros_like(t)
    for mult, amp, decay in [(1, 1, 1.1), (2, .32 * soft, 1.9), (3, .10 * soft, 3.0), (4, .05 * soft, 4.5)]:
        y += amp * np.sin(2 * np.pi * f * mult * t + rng.uniform(0, .3)) * np.exp(-t * decay * (f / 330) ** .35)
    y *= 1 - np.exp(-t / .012)
    return y * vel * np.minimum(1, (secs - t) / .3)


def pad(f, secs, vel):
    """Slow strings: detuned voices that swell in and out."""
    t = np.arange(int(SR * secs)) / SR
    y = np.zeros((2, len(t)))
    for side in (0, 1):
        for cents in (-6, 0, 5):
            g = f * 2 ** ((cents + (side * 3 - 1.5)) / 1200)
            ph = rng.uniform(0, 6.28)
            y[side] += np.sin(2 * np.pi * g * t + ph) + .22 * np.sin(4 * np.pi * g * t + ph) + .07 * np.sin(6 * np.pi * g * t)
    return y * vel / 3 * np.sin(np.pi * np.clip(t / secs, 0, 1)) ** .8


def bass(f, secs, vel):
    t = np.arange(int(SR * secs)) / SR
    y = (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.exp(-t * .55)
    return y * vel * (1 - np.exp(-t / .04)) * np.minimum(1, (secs - t) / .4)


class Tape:
    """A stereo loop: anything running past the end carries on at the start."""

    def __init__(self, secs):
        self.n = int(SR * secs)
        self.dry, self.wet = np.zeros((2, self.n)), np.zeros((2, self.n))

    def add(self, y, at, pan=0.0, send=.4):
        if y.ndim == 1:
            y = np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)])
        idx = (int(at * SR) + np.arange(y.shape[1])) % self.n
        for c in (0, 1):
            np.add.at(self.dry[c], idx, y[c])
            np.add.at(self.wet[c], idx, y[c] * send)

    def finish(self, room, cutoff, rms_db):
        t = np.arange(int(SR * room)) / SR
        out = np.zeros((2, self.n))
        f = np.fft.rfftfreq(self.n, 1 / SR)
        for c in (0, 1):
            ir = rng.normal(size=len(t)) * np.exp(-t * 6.9 / room) * np.minimum(1, t / .02)
            ir /= np.sqrt((ir ** 2).sum())
            tail = np.fft.rfft(self.wet[c]) * np.fft.rfft(ir, self.n) / (1 + (f / 1800) ** 2)
            both = np.fft.rfft(self.dry[c]) + tail
            both *= 1 / np.sqrt(1 + (f / cutoff) ** 4) * (f / np.sqrt(f ** 2 + 35 ** 2))
            out[c] = np.fft.irfft(both, self.n)
        out *= 10 ** (rms_db / 20) / np.sqrt((out ** 2).mean())
        out = np.tanh(out * 1.05) / 1.05
        # Breathes out before the loop and in after it, so the join can't be heard.
        t = np.arange(self.n) / SR
        return out * np.minimum(1, t / 1.2) * np.minimum(1, (t[-1] - t) / 3.0)


def day():
    beat = 60 / 63
    bar = beat * 4
    chords = [
        ('D2', ['D3', 'A3', 'C#4', 'F#4', 'E4']), ('B1', ['B2', 'F#3', 'A3', 'D4', 'C#4']),
        ('G1', ['G2', 'D3', 'F#3', 'B3', 'A3']), ('A1', ['A2', 'E3', 'G3', 'B3', 'D4']),
        ('F#1', ['F#2', 'C#3', 'E3', 'A3', 'C#4']), ('G1', ['G2', 'D3', 'F#3', 'A3', 'D4']),
        ('E2', ['E3', 'B3', 'D4', 'G4', 'F#4']), ('A1', ['A2', 'E3', 'G3', 'D4', 'E4']),
    ]
    # (bar, beat, note, length in beats): short phrases with room between them.
    tune = [
        (4, 0, 'F#5', 3), (4, 3, 'E5', 1), (5, 0, 'C#5', 4), (6, 1, 'D5', 1.5), (6, 2.5, 'B4', 1.5), (7, 0, 'A4', 4),
        (9, 2, 'A4', 1), (9, 3, 'B4', 1), (10, 0, 'D5', 3), (10, 3, 'F#5', 1), (11, 0, 'E5', 4),
        (13, 1, 'E5', 1), (13, 2, 'C#5', 2), (14, 0, 'D5', 2), (14, 2, 'G4', 2), (15, 0, 'A4', 4),
        (18, 0, 'B4', 2), (18, 2, 'D5', 2), (19, 0, 'E5', 4), (20, 0, 'F#5', 2), (20, 2, 'A5', 2), (21, 0, 'E5', 4), (22, 1, 'D5', 1.5), (22, 2.5, 'B4', 1.5),
    ]
    tape = Tape(bar * 24)
    for b in range(24):
        root, notes = chords[b % 8]
        tape.add(bass(hz(root), bar * 1.05, .34), b * bar, 0, .08)
        for i, n in enumerate(notes[1:4]):
            tape.add(pad(hz(n), bar * 1.6, .085), b * bar - bar * .25, 0, .5)
        for i, k in enumerate([0, 1, 2, 3, 4, 3, 2, 1] if b % 2 == 0 else [0, 2, 1, 3, 4, 2, 3, 1]):
            if b % 4 == 3 and i > 4:
                continue
            tape.add(keys(hz(notes[k]), 3.6, .15 * rng.uniform(.75, 1) * (1.15 if i == 0 else 1), .8), b * bar + i * beat / 2 + rng.uniform(0, .018), -.45 + i * .12, .55)
    for b, at, n, l in tune:
        tape.add(keys(hz(n), l * beat + 2.6, .2, .55), (b * 4 + at) * beat + rng.uniform(0, .02), .22, .8)
    return tape.finish(3.2, 3600, -23)


def night():
    beat = 60 / 54
    bar = beat * 4
    chords = [
        ('A1', ['A2', 'E3', 'G3', 'B3', 'C4']), ('F1', ['F2', 'C3', 'E3', 'A3', 'G3']),
        ('D2', ['D3', 'A3', 'C4', 'E4', 'F4']), ('E1', ['E2', 'B2', 'D3', 'A3', 'G3']),
        ('A1', ['A2', 'E3', 'G3', 'C4', 'B3']), ('C2', ['C3', 'G3', 'B3', 'E4', 'D4']),
        ('F1', ['F2', 'C3', 'G3', 'A3', 'E4']), ('E1', ['E2', 'B2', 'D3', 'G#3', 'B3']),
    ]
    tune = [
        (2, 2, 'E4', 1), (2, 3, 'A4', 1), (3, 0, 'G4', 4), (5, 1, 'B4', 1), (5, 2, 'G4', 2), (6, 0, 'E4', 4), (7, 2, 'D4', 2),
        (8, 0, 'C5', 3), (8, 3, 'B4', 1), (9, 0, 'G4', 4), (10, 2, 'A4', 1), (10, 3, 'C5', 1), (11, 0, 'B4', 4), (13, 0, 'E5', 3), (13, 3, 'D5', 1), (14, 0, 'C5', 2), (14, 2, 'A4', 2), (15, 0, 'G#4', 4),
        (18, 1, 'F4', 1), (18, 2, 'E4', 2), (19, 0, 'D4', 4), (20, 2, 'E4', 2), (21, 0, 'G4', 3), (22, 0, 'A4', 4),
    ]
    tape = Tape(bar * 24)
    for b in range(24):
        root, notes = chords[b % 8]
        tape.add(bass(hz(root) * (2 if hz(root) < 42 else 1), bar * 1.1, .4), b * bar, 0, .1)
        for n in notes[1:5]:
            tape.add(pad(hz(n), bar * 1.7, .1), b * bar - bar * .3, 0, .7)
        for i, k in enumerate([0, 2, 4]):
            tape.add(keys(hz(notes[k]), 5, .15 * rng.uniform(.8, 1), .4), b * bar + i * beat + rng.uniform(.005, .03), -.3 + i * .3, .9)
    for b, at, n, l in tune:
        tape.add(keys(hz(n), l * beat + 4, .22, .35), (b * 4 + at) * beat + rng.uniform(0, .03), .1, 1.1)
    # Night air: soft noise that rises and falls once every four bars.
    t = np.arange(tape.n) / SR
    air = np.fft.rfft(rng.normal(size=tape.n))
    f = np.fft.rfftfreq(tape.n, 1 / SR)
    air = np.fft.irfft(air * (f / 300) / (1 + (f / 420) ** 3), tape.n)
    air /= np.abs(air).max()
    tape.dry += air * .05 * (.6 - .4 * np.cos(2 * np.pi * t / (bar * 4)))
    return tape.finish(4.5, 2400, -23)


def save(name, y):
    peak = np.abs(y).max()
    print(f'{name}: {y.shape[1] / SR:.1f} s, peak {20 * np.log10(peak):.1f} dB, rms {10 * np.log10((y ** 2).mean()):.1f} dB')
    assert peak < .9
    with tempfile.TemporaryDirectory() as d:
        wav = Path(d) / 'x.wav'
        with wave.open(str(wav), 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((y.T * 32767).astype('<i2').tobytes())
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '96000', '-q', '127', str(wav), str(OUT / f'{name}.m4a')], check=True)


save('day', day())
save('night', night())
