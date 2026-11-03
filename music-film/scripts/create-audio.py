"""Render the original, deterministic score for the 108-second music-theory film.

Python 3.9+, standard library only. Run from any directory:
    python music-film/scripts/create-audio.py

The soundtrack contains no speech or sampled recordings. Piano/bell and pad
voices are additive synthesis; demonstration notes are tuned to A4 = 440 Hz.
"""

from array import array
import json
import math
from pathlib import Path
import random
import struct
import wave


ROOT = Path(__file__).resolve().parents[1]
RATE = 44100
DURATION = 108.0
LENGTH = int(RATE * DURATION)
TAU = 2.0 * math.pi
RNG = random.Random(831)


def hz(midi):
    return 440.0 * 2.0 ** ((midi - 69) / 12.0)


def smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3.0 - 2.0 * x)


def buffer():
    return array("f", [0.0]) * LENGTH


bed_l, bed_r = buffer(), buffer()
demo_l, demo_r = buffer(), buffer()


def add_sound(samples, start, gain, pan, target="bed", space=True):
    """Equal-power stereo placement with three restrained early reflections."""
    left, right = (bed_l, bed_r) if target == "bed" else (demo_l, demo_r)
    start_index = round(start * RATE)
    left_gain = gain * math.cos((pan + 1.0) * math.pi / 4.0)
    right_gain = gain * math.sin((pan + 1.0) * math.pi / 4.0)
    count = min(len(samples), LENGTH - start_index)
    for i in range(max(0, -start_index), count):
        val = samples[i]
        left[start_index + i] += val * left_gain
        right[start_index + i] += val * right_gain
    if space:
        for delay, attenuation, cross in ((0.073, 0.105, True), (0.137, 0.07, False), (0.227, 0.04, True)):
            offset = start_index + round(delay * RATE)
            gl, gr = (right_gain, left_gain) if cross else (left_gain, right_gain)
            for i in range(max(0, -offset), min(len(samples), LENGTH - offset)):
                val = samples[i] * attenuation
                left[offset + i] += val * gl
                right[offset + i] += val * gr


def piano(midi, hold=0.48, bright=False):
    """Soft struck strings, with harmonic-dependent decay and smooth release."""
    frequency = hz(midi)
    duration = hold + 1.1
    out = array("f")
    harmonics = ((1, 1.0), (2, 0.32), (3, 0.13), (4, 0.044), (5, 0.018))
    if bright:
        harmonics += ((6, 0.012),)
    for i in range(round(duration * RATE)):
        t = i / RATE
        attack = 1.0 - math.exp(-t * 360.0)
        release = 1.0 if t <= hold else math.exp(-(t - hold) * 5.8)
        fade = min(1.0, max(0.0, (duration - t) / 0.07))
        sample = 0.0
        for partial, strength in harmonics:
            # Tiny, physically plausible string inharmonicity; fundamental exact.
            detune = 1.0 + 0.000017 * (partial * partial - 1)
            phase = TAU * frequency * partial * detune * t
            sample += strength * math.sin(phase) * math.exp(-t * (0.55 + partial * 0.23))
        # A quiet sympathetic string adds width without beating on examples.
        sample += 0.025 * math.sin(TAU * frequency * 1.0012 * t) * math.exp(-t * 1.7)
        out.append(sample * attack * release * fade / 1.45)
    return out


def pad(midi, duration, phase):
    frequency = hz(midi)
    out = array("f")
    for i in range(round(duration * RATE)):
        t = i / RATE
        envelope = smooth(t / 2.2) * smooth((duration - t) / 2.5)
        breathing = 0.84 + 0.16 * math.sin(TAU * 0.065 * t + phase)
        a = math.sin(TAU * frequency * t + 0.13 * math.sin(TAU * 0.19 * t + phase))
        b = math.sin(TAU * frequency * 1.0018 * t + phase) * 0.22
        c = math.sin(TAU * frequency * 2.0 * t) * 0.095
        out.append((a + b + c) * envelope * breathing * 0.72)
    return out


def shimmer(duration=1.5):
    out = array("f")
    filtered_noise = 0.0
    for i in range(round(duration * RATE)):
        t = i / RATE
        envelope = math.sin(math.pi * t / duration) ** 2
        filtered_noise = filtered_noise * 0.94 + (RNG.random() * 2.0 - 1.0) * 0.06
        airy = filtered_noise * 0.5
        chime = (math.sin(TAU * 1046.5023 * t) + 0.45 * math.sin(TAU * 1567.9817 * t)) * 0.022
        out.append((airy + chime) * envelope)
    return out


def wood_tick(accent=False):
    duration = 0.12
    frequency = 690.0 if accent else 890.0
    out = array("f")
    for i in range(round(duration * RATE)):
        t = i / RATE
        attack = smooth(t / 0.0025)
        decay = math.exp(-t * 57.0) * smooth((duration - t) / 0.025)
        val = math.sin(TAU * frequency * t) + 0.2 * math.sin(TAU * frequency * 2.61 * t)
        out.append(val * attack * decay * (0.8 if accent else 0.6))
    return out


def verify_output_pitch(path, cues):
    """Independently check the fundamental of each example in the actual WAV."""
    with wave.open(str(path), "rb") as stream:
        pcm = array("h", stream.readframes(stream.getnframes()))
    checks = []
    for category in ("pitchComparison", "keyboard", "melody"):
        for event in cues[category]:
            start = round((event["at"] + 0.065) * RATE)
            count = round(0.30 * RATE)
            samples = [(pcm[2 * i] + pcm[2 * i + 1]) / 65534
                       for i in range(start, start + count, 4)]
            samples = [v * (0.5 - 0.5 * math.cos(TAU * j / (len(samples) - 1)))
                       for j, v in enumerate(samples)]
            powers = {}
            for midi in range(47, 75):
                coefficient = 2 * math.cos(TAU * hz(midi) / (RATE / 4))
                q1 = q2 = 0.0
                for sample in samples:
                    q0 = sample + coefficient * q1 - q2
                    q2, q1 = q1, q0
                powers[midi] = q1 * q1 + q2 * q2 - coefficient * q1 * q2
            detected = max(powers, key=powers.get)
            checks.append({"at": event["at"], "expectedNote": event["note"],
                           "expectedMidi": event["midi"], "detectedMidi": detected,
                           "passed": detected == event["midi"]})
    assert all(check["passed"] for check in checks), checks
    return {"method": "Hann-windowed Goertzel analysis of final WAV, scanning MIDI 47-74 at each demonstration onset +65 ms for 300 ms.",
            "checkedNotes": len(checks), "passedNotes": sum(c["passed"] for c in checks),
            "notes": checks}


def main():
    print("Rendering original atmospheric score...", flush=True)
    # A quiet, original C-major harmonic bed: spacious voicings, no percussion.
    harmony = [
        (0.0, 11.5, [48, 55, 59, 64, 74]),
        (8.7, 14.8, [45, 52, 55, 60, 71]),
        (20.0, 18.5, [41, 48, 57, 64, 67]),
        (34.8, 20.7, [48, 55, 60, 64, 74]),
        (51.8, 19.0, [43, 50, 55, 60, 69]),
        (66.8, 20.5, [45, 52, 57, 60, 67]),
        (83.8, 18.6, [41, 48, 57, 60, 67]),
        (99.0, 9.0, [36, 48, 55, 64, 74]),
    ]
    for start, duration, notes in harmony:
        for j, midi in enumerate(notes):
            add_sound(pad(midi, duration, j * 1.17), start, 0.017 if j < 3 else 0.011,
                      (j - 2) * 0.23, space=False)
    # Sparse handwritten piano motifs leave room to read the Chinese captions.
    motifs = [
        (0.9, [72, 76, 79, 74, 76, 72], [0, 1.15, 2.35, 4.25, 5.45, 6.6]),
        (9.65, [69, 76, 71], [0, 1.15, 2.35]),
        (21.7, [69, 72], [0, 1.25]),
        (32.0, [67, 72, 76], [0, 1.1, 2.3]),
        (36.85, [72, 79, 76, 74, 67, 72, 76], [0, 1.35, 3.0, 5.1, 7.0, 9.2, 12.0]),
        (54.0, [67, 74, 72, 69, 74, 79], [0, 1.4, 3.7, 6.0, 8.4, 11.0]),
        (68.8, [69, 72, 76], [0, 1.5, 3.3]),
        (82.4, [67, 72], [0, 1.2]),
        (85.8, [72, 79], [0, 1.25]),
        (100.3, [67, 72, 76, 79, 84], [0, 0.65, 1.3, 2.15, 3.0]),
    ]
    for start, notes, offsets in motifs:
        for j, (midi, offset) in enumerate(zip(notes, offsets)):
            add_sound(piano(midi, 0.75 if start < 99 else 2.1), start + offset,
                      0.105 if start < 99 else 0.12, math.sin(j * 1.5) * 0.35)
    for boundary in (9, 21, 36, 53, 68, 85, 101):
        add_sound(shimmer(), boundary - 0.7, 0.24, 0.1 if boundary % 2 else -0.1)

    cues = {"durationSeconds": DURATION, "sampleRate": RATE, "channels": 2,
            "tuning": "A4=440 Hz; equal temperament", "voice": False,
            "pitchComparison": [], "keyboard": [], "rhythm": [], "melody": []}

    for at, midi, name in ((14.0, 48, "C3"), (17.0, 72, "C5")):
        add_sound(piano(midi, 1.65), at, 0.30, 0.0, target="demo")
        cues["pitchComparison"].append({"at": at, "note": name, "midi": midi, "hz": hz(midi)})

    for j, (midi, name) in enumerate(zip([60, 62, 64, 65, 67, 69, 71, 72],
                                         ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"])):
        at = 25.0 + j * 0.75
        add_sound(piano(midi, 0.48), at, 0.29, (j - 3.5) * 0.022, target="demo")
        cues["keyboard"].append({"at": at, "note": name, "midi": midi, "hz": hz(midi)})

    for group in range(2):
        for beat in range(4):
            at = 76.0 + group * 3.0 + beat * 0.75
            add_sound(wood_tick(beat == 0), at, 0.31, 0.0, target="demo", space=False)
            cues["rhythm"].append({"at": at, "group": group + 1, "beat": beat + 1, "accent": beat == 0})

    melody = [(60, "C4", 1), (60, "C4", 1), (67, "G4", 1), (67, "G4", 1),
              (69, "A4", 1), (69, "A4", 1), (67, "G4", 2),
              (65, "F4", 1), (65, "F4", 1), (64, "E4", 1), (64, "E4", 1),
              (62, "D4", 1), (62, "D4", 1), (60, "C4", 2)]
    at = 89.0
    for midi, name, beats in melody:
        hold = beats * 0.6 - 0.10
        add_sound(piano(midi, hold), at, 0.285, 0.0, target="demo")
        cues["melody"].append({"at": round(at, 3), "note": name, "midi": midi,
                               "hz": hz(midi), "beats": beats, "duration": beats * 0.6})
        at += beats * 0.6
    cues["melodyEnd"] = round(at, 3)

    # Suppress accompaniment around all instructional audio, with smooth ramps.
    duck_windows = [(13.45, 19.9, 0.022), (24.40, 31.65, 0.016),
                    (75.35, 82.1, 0.006), (88.25, 99.4, 0.010)]
    for start, end, floor in duck_windows:
        fade_time = 0.38
        for i in range(round((start - fade_time) * RATE), min(LENGTH, round((end + fade_time) * RATE))):
            t = i / RATE
            if t < start:
                gain = 1.0 - smooth((t - start + fade_time) / fade_time) * (1.0 - floor)
            elif t > end:
                gain = floor + smooth((t - end) / fade_time) * (1.0 - floor)
            else:
                gain = floor
            bed_l[i] *= gain
            bed_r[i] *= gain

    print("Mastering and writing stereo WAV...", flush=True)
    left, right = bed_l, bed_r
    peak = 0.0
    for i in range(LENGTH):
        t = i / RATE
        envelope = smooth(t / 0.75) * smooth((DURATION - t) / 3.0)
        left[i] = (left[i] + demo_l[i]) * envelope
        right[i] = (right[i] + demo_r[i]) * envelope
        peak = max(peak, abs(left[i]), abs(right[i]))
    # Fixed ceiling at -2.0 dBFS, no limiter or clipping; preserve dynamics.
    master_gain = 10.0 ** (-2.0 / 20.0) / peak
    output_path = ROOT / "public" / "audio" / "score.wav"
    output_path.parent.mkdir(parents=True, exist_ok=True)
    pcm = array("h")
    sq_sum = 0.0
    max_jump = 0.0
    previous_l = previous_r = 0.0
    block_rms = []
    block_sum = 0.0
    for i in range(LENGTH):
        l, r = left[i] * master_gain, right[i] * master_gain
        sq_sum += l * l + r * r
        block_sum += l * l + r * r
        max_jump = max(max_jump, abs(l - previous_l), abs(r - previous_r))
        previous_l, previous_r = l, r
        pcm.append(round(l * 32767.0))
        pcm.append(round(r * 32767.0))
        if (i + 1) % RATE == 0:
            value = math.sqrt(block_sum / (2 * RATE))
            block_rms.append(round(20.0 * math.log10(max(value, 1e-12)), 2))
            block_sum = 0.0
    with wave.open(str(output_path), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(pcm.tobytes())

    # Read the artifact back instead of assuming the writer succeeded.
    with wave.open(str(output_path), "rb") as wav:
        assert wav.getnframes() == LENGTH
        assert wav.getnchannels() == 2
        assert wav.getsampwidth() == 2
        assert wav.getframerate() == RATE
        first_frame = struct.unpack("<hh", wav.readframes(1))
        wav.setpos(LENGTH - 1)
        last_frame = struct.unpack("<hh", wav.readframes(1))
    assert first_frame == (0, 0) and last_frame == (0, 0)
    assert max(abs(v) for v in pcm) < 32767
    assert cues["melodyEnd"] == 98.6

    report = {
        "file": str(output_path.resolve()), "durationSeconds": DURATION,
        "format": "PCM signed 16-bit little endian", "sampleRate": RATE,
        "channels": 2, "frames": LENGTH, "bytes": output_path.stat().st_size,
        "peakDbfs": round(20 * math.log10(max(abs(v) for v in pcm) / 32767), 3),
        "rmsDbfs": round(20 * math.log10(math.sqrt(sq_sum / (2 * LENGTH))), 3),
        "clippedSamples": sum(1 for v in pcm if abs(v) >= 32767),
        "firstFrame": list(first_frame), "lastFrame": list(last_frame),
        "maxAdjacentSampleDifference": round(max_jump, 6),
        "oneSecondRmsDbfs": block_rms,
        "demonstrationAccompanimentReductionDb": [round(20 * math.log10(w[2]), 2) for w in duck_windows],
        "melodyEnd": cues["melodyEnd"], "speech": False,
        "source": "Original additive synthesis; traditional public-domain melody demonstration.",
        "deterministicSeed": 831,
        "validation": "WAV reopened; sample count, stereo, sample rate, bit depth, zero-valued edge frames and absence of clipping verified. Cue schedule assertions passed.",
        "independentOutputPitchValidation": verify_output_pitch(output_path, cues),
    }
    cues_path = ROOT / "src" / "audio-cues.json"
    cues_path.parent.mkdir(parents=True, exist_ok=True)
    cues_path.write_text(json.dumps(cues, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report_path = ROOT / "out" / "audio-check.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "oneSecondRmsDbfs"}, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    main()
