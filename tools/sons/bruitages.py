"""Fabrique tous les bruitages du jeu (numpy + scipy + soundfile). Tout est calculé, sauf les lames et le cheval : de vrais enregistrements CC0 (sources/).

    python tools/sons/bruitages.py client/src/maquette3d/sons [nom ...]

Un son = un fichier `nom.ogg` ; `nom_1.ogg`, `nom_2.ogg`... = variantes tirées au hasard. Pour mettre un vrai enregistrement,
il suffit de remplacer le fichier (et de retirer le nom d'ici, sinon le script l'écrase).
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

SR = 44100
rng = np.random.default_rng(7)
OUT: dict[str, np.ndarray] = {}


# --- briques -------------------------------------------------------------------------------------------------------
def T(sec): return np.arange(int(sec * SR)) / SR
def noise(sec): return rng.standard_normal(int(sec * SR))
def curve(sec, *points):
    """Ligne brisée : (instant de 0 à 1, valeur)..."""
    x, y = zip(*points)
    return np.interp(np.linspace(0, 1, int(sec * SR)), x, y)
def band(x, lo, hi, order=2): return sosfilt(butter(order, [lo, min(hi, SR * 0.45)], 'band', fs=SR, output='sos'), x)
def low(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def high(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def decay(sec, tau, attack=0.002):
    t = T(sec)
    return np.minimum(1, t / attack) * np.exp(-t / tau)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def unit(x): return x / (np.max(np.abs(x)) + 1e-9)


def sweep(x, freq, q):
    """Passe-bande dont la fréquence bouge (filtre à variables d'état) : le cœur d'un « fouch »."""
    f = 2 * np.sin(np.pi * np.minimum(freq, SR / 7) / SR)
    q = np.broadcast_to(q, len(x))
    lo = bd = 0.0
    out = np.empty(len(x))
    for i in range(len(x)):
        lo += f[i] * bd
        bd += f[i] * (x[i] - lo - bd / q[i])
        out[i] = bd
    return out


def mix(sec, *layers):
    """Couches (instant en s, volume, son)."""
    out = np.zeros(int(sec * SR))
    for at, gain, x in layers:
        i = int(at * SR)
        x = x[:max(0, len(out) - i)]
        out[i:i + len(x)] += gain * x
    return out


def whoosh(sec, f0, f1, f2, q=1.6, peak=0.55, edge=0.0):
    """Air fendu : monte jusqu'à f1 au passage, retombe à f2. edge = sifflement de la lame."""
    env = curve(sec, (0, 0), (peak * 0.6, 0.25), (peak, 1), (min(0.98, peak + 0.15), 0.5), (1, 0)) ** 1.5
    x = unit(sweep(noise(sec), curve(sec, (0, f0), (peak, f1), (1, f2)), q)) * env
    if edge:
        x += edge * unit(sweep(noise(sec), curve(sec, (0, f0 * 3), (peak, f1 * 3.2), (1, f2 * 2.5)), 9)) * env ** 2
    return x


def thump(sec, f0, f1, tau, k=1.5):
    f = f1 + (f0 - f1) * np.exp(-T(sec) / 0.03)
    return drive(np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(sec, tau, 0.001), k)


def ring(sec, freqs, tau, bright=1.0, beat=0.004):
    """Métal : partiels inharmoniques, chacun dédoublé (battement), les aigus meurent plus vite."""
    t = T(sec)
    out = np.zeros(len(t))
    for i, f in enumerate(freqs):
        d = tau / (1 + 0.45 * i)
        for g in (1, 1 + beat):
            out += bright ** i * np.sin(2 * np.pi * f * g * t + rng.uniform(0, 6.3)) * np.exp(-t / d)
    return unit(out) * np.minimum(1, t / 0.0008)


def crackle(sec, count, lo, hi, tau=0.006, spread=2.0):
    """Os, pierre, chair qui cède : petites ruptures serrées au début."""
    out = np.zeros(int(sec * SR))
    for at in rng.random(count) ** spread * sec * 0.85:
        n = noise(0.04) * decay(0.04, tau * rng.uniform(0.5, 1.6), 0.0005)
        i = int(at * SR)
        n = n[:len(out) - i]
        out[i:i + len(n)] += n * rng.uniform(0.3, 1)
    return unit(band(out, lo, hi))


def roar(sec, pitch, env, formants, rough=0.6, air=0.35, sub=0.5, trill=0.0):
    """Gorge de monstre. pitch, env : points de curve(). formants : [(points de fréquence, q, volume)]."""
    n = int(sec * SR)
    wander = low(noise(sec), 14)
    wander = wander / (np.std(wander) + 1e-9)
    f = curve(sec, *pitch) * (1 + 0.035 * rough * wander)
    if trill: f = f * (1 + trill * np.sin(2 * np.pi * 27 * T(sec)))
    phase = np.cumsum(f) / SR
    voice = sum(w * (2 * ((phase * m + o) % 1) - 1) for m, o, w in [(1, 0, 1), (1.013, 0.3, 0.7), (0.5, 0.1, sub), (0.252, 0.2, sub * 0.6)])
    flutter = 1 + rough * 0.7 * np.sign(np.sin(2 * np.pi * np.cumsum(f * 0.25) / SR + wander)) * rng.uniform(0.6, 1, n // 400 + 1).repeat(400)[:n]
    breath = noise(sec)
    source = drive(voice * flutter * 0.6 + breath * air, 1.6)
    out = sum(g * unit(sweep(source, curve(sec, *pts), q)) for pts, q, g in formants)
    chest = low(voice, 160)
    return drive(unit(out + 0.45 * unit(chest)) * curve(sec, *env), 2.2)


def hall(x, sec=0.7, wet=0.18, dark=2600):
    """Écho court d'une grande cour de pierre : tous les sons viennent du même endroit."""
    tail = low(noise(sec), dark) * np.exp(-T(sec) / (sec / 5)) * curve(sec, (0, 0), (0.03, 1), (1, 1))
    tail /= np.sqrt(np.sum(tail ** 2))
    y = np.concatenate([x, np.zeros(len(tail) - 1)])
    return y + wet * fftconvolve(x, tail)


def save(name, x, level, wet=0.18, sec=0.7, dark=2600):
    """level : volume perçu visé (RMS des 80 ms les plus fortes, en dB)."""
    x = high(hall(x, sec, wet, dark), 28)
    loudest = lambda y: np.sqrt(np.convolve(y ** 2, np.ones(int(0.08 * SR)) / int(0.08 * SR)).max())
    # Un petit haut-parleur ne rend rien sous 180 Hz : le grave ne doit jamais porter le son à lui seul.
    deep = sosfiltfilt(butter(4, 180, 'low', fs=SR, output='sos'), x)  # sans décalage : grave + reste = le son entier
    rest = x - deep
    x = rest + deep * min(1, 1.2 * loudest(rest) / (loudest(deep) + 1e-9))
    x = x * 10 ** (level / 20) / loudest(x)
    x = np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x)
    loud = np.nonzero(np.abs(x) > 0.0015)[0]
    x = x[:loud[-1] + 1]
    fade = min(len(x), int(0.03 * SR))
    x[-fade:] *= np.linspace(1, 0, fade)
    OUT[name] = x


# --- chasseurs -----------------------------------------------------------------------------------------------------
STEEL = [1870, 2790, 4130, 5320, 7010, 8900]
PLATE = [412, 655, 987, 1490, 2210, 3130, 4480]


def hunters():
    save('epaule', mix(0.5, (0, 0.6, whoosh(0.4, 110, 380, 120)), (0.1, 0.5, thump(0.25, 120, 55, 0.07)), (0.08, 0.25, crackle(0.3, 14, 900, 5000))), -19)

    save('tete', mix(0.5, (0, 0.8, crackle(0.12, 12, 1800, 9000, 0.004, 1.3)), (0, 0.6, ring(0.4, [980, 1530, 2380, 3570], 0.07))), -20)  # corne fendue, ajouté au coup

    for i, f in enumerate([523, 698, 1047], 1):  # niveaux de charge : quinte, puis octave
        save(f'charge_{i}', mix(0.8, (0, 0.6, ring(0.7, [f, f * 2, f * 3.01, f * 4.2], 0.2, 0.55)), (0, 0.3, whoosh(0.3, 900, 2500 + 900 * i, 5000, 2, 0.2)),
                                (0, 0.25 * i, thump(0.3, 110, 60, 0.09))), -23 + 1.5 * i)
    save('preshot', mix(1.2, (0, 0.7, ring(1.1, [784, 1175, 1568, 2349, 3140], 0.35, 0.7)), (0.06, 0.6, ring(1.0, [1175, 1760, 2350, 3520], 0.35, 0.7))), -19)
    save('elan', mix(1.1, (0, 0.7, whoosh(0.5, 500, 3800, 6500, 2.4, 0.6)), *[(0.05 * k, 0.4, ring(0.8, [f, f * 2.01, f * 3.02], 0.24, 0.5)) for k, f in enumerate([659, 880, 1319])]), -19)
    save('degaine', mix(0.6, (0, 0.6, unit(sweep(noise(0.3), curve(0.3, (0, 2500), (1, 6500)), 7)) * curve(0.3, (0, 0), (0.7, 1), (1, 0.1))),
                        (0.2, 0.35, ring(0.4, STEEL, 0.13))), -26)
    save('range', mix(0.5, (0, 0.6, unit(sweep(noise(0.26), curve(0.26, (0, 5500), (1, 1800)), 6)) * curve(0.26, (0, 0), (0.5, 0.8), (1, 0.2))),
                      (0.24, 0.9, thump(0.12, 240, 110, 0.03)), (0.24, 0.3, crackle(0.08, 6, 1500, 6000))), -27)
    for i in (1, 2, 3, 4):
        save(f'pas_{i}', mix(0.2, (0, 0.9, thump(0.1, 150 + 14 * i, 75, 0.022)), (0.004, 0.5, crackle(0.09, 9, 900 + 150 * i, 5200, 0.004))), -33, wet=0.1)
    for i in (1, 2):
        save(f'roulade_{i}', mix(0.6, (0, 0.8, band(noise(0.42), 250, 1500) * curve(0.42, (0, 0), (0.2, 0.7), (0.45, 0.3), (0.7, 0.8), (1, 0))),
                                 (0.1, 0.6, thump(0.15, 130, 60, 0.045)), (0.3, 0.45, thump(0.15, 150, 70, 0.035)), (0.05, 0.25, crackle(0.4, 18, 1500, 6000, spread=1))), -24)
    save('ecu', mix(0.3, (0, 0.6, thump(0.12, 200, 110, 0.03)), (0, 0.35, ring(0.25, PLATE, 0.05))), -28)
    for i in (1, 2):
        save(f'bloque_{i}', mix(0.9, (0, 1, thump(0.35, 180, 62, 0.09, 2)), (0, 0.75, ring(0.8, [f * (0.94 + 0.05 * i) for f in PLATE], 0.2, 0.85)),
                                (0, 0.5, high(noise(0.05), 1500) * decay(0.05, 0.009))), -15)
    save('parfaite', mix(2.0, (0, 0.95, ring(1.9, [1046, 1571, 2093, 3142, 4710, 6290], 0.55, 0.8)), (0, 1, thump(0.45, 200, 55, 0.12, 2.5)), (0, 0.9, high(noise(0.06), 2500) * decay(0.06, 0.008)),
                         (0.05, 0.5, ring(1.6, [2093, 3136, 4186, 6272], 0.45, 0.6)), (0.02, 0.45, whoosh(0.6, 2500, 7000, 2500, 3, 0.15)), (0.03, 0.4, crackle(0.5, 34, 3000, 8000, 0.006, 1.4))), -11, wet=0.35)
    save('brisee', mix(1.0, (0, 1, thump(0.5, 140, 42, 0.14, 2.5)), (0, 0.6, ring(0.7, [f * 0.8 for f in PLATE], 0.14)), (0.02, 0.8, crackle(0.5, 40, 500, 5000, 0.01))), -13)
    save('encaisse', mix(0.5, (0, 1, thump(0.3, 140, 60, 0.08, 2)), (0, 0.4, ring(0.35, PLATE, 0.08)), (0, 0.5, low(noise(0.12), 1200) * decay(0.12, 0.03))), -17)
    for i in (1, 2):
        save(f'blesse_{i}', mix(0.6, (0, 1.1, thump(0.35, 170, 48, 0.1, 2.5)), (0, 0.8, low(noise(0.2), 1500) * decay(0.2, 0.04)), (0.01, 0.35, crackle(0.25, 18, 800, 4000))), -14)
    save('a_terre', mix(1.6, (0, 0.8, thump(0.4, 120, 45, 0.12, 2)), (0.25, 0.5, thump(0.3, 110, 50, 0.07)), (0.02, 0.4, crackle(0.5, 26, 700, 4500)),
                        (0.1, 0.4, ring(1.4, [147, 220.5, 294.8, 440], 0.6, 0.6))), -16, wet=0.35)
    save('releve', mix(1.5, *[(0.09 * k, 0.5, ring(1.1, [f, f * 2, f * 3.01], 0.35, 0.45)) for k, f in enumerate([392, 523, 659, 784])], (0, 0.3, whoosh(0.7, 300, 1800, 3500, 2, 0.7))), -18)
    save('bouscule', mix(0.3, (0, 0.9, thump(0.16, 170, 80, 0.045)), (0, 0.5, band(noise(0.14), 300, 1800) * decay(0.14, 0.035, 0.01)), (0, 0.12, ring(0.2, PLATE, 0.04))), -23)


# --- monstres ------------------------------------------------------------------------------------------------------
def quake(sec, depth, gravel=60):
    """Tonnes de chair contre la pierre : le choc, le grondement, les gravats."""
    return mix(sec, (0, 1.4, thump(0.9, 110, depth, 0.28, 3)), (0, 1.6, band(noise(0.5), 160, 1500) * decay(0.5, 0.09)), (0, 0.8, high(noise(0.06), 1200) * decay(0.06, 0.01)),
               (0.02, 0.7, low(noise(sec - 0.05), 220) * decay(sec - 0.05, 0.35, 0.02)), (0.03, 0.9, crackle(sec - 0.1, gravel, 500, 4200, 0.012, 1.6)))


def monsters():
    wyvern = lambda k: [([(0, 700 * k), (0.3, 1250 * k), (0.8, 1000 * k), (1, 600 * k)], 5, 1), ([(0, 1700 * k), (0.3, 2700 * k), (1, 1900 * k)], 7, 0.8),
                        ([(0, 3200), (1, 3900)], 5, 0.35)]
    beast = lambda k: [([(0, 260 * k), (0.35, 520 * k), (1, 300 * k)], 3.5, 1), ([(0, 750 * k), (0.35, 1150 * k), (1, 800 * k)], 5, 0.55), ([(0, 2200), (1, 1900)], 4, 0.15)]
    for i, k in enumerate([1, 1.12], 1):
        save(f'vouivre_mal_{i}', roar(0.55, [(0, 340 * k), (0.2, 460 * k), (1, 180 * k)], [(0, 0), (0.08, 1), (0.5, 0.7), (1, 0)], wyvern(1.1 * k), 0.7, 0.45), -16, 0.25)
    save('gueule', roar(0.42, [(0, 120), (0.5, 230), (1, 280)], [(0, 0), (0.6, 0.8), (0.9, 1), (1, 0)], wyvern(0.8), 0.9, 0.7), -18)  # signal de la morsure
    for i in (1, 2):  # mâchoires
        save(f'croc_{i}', mix(0.6, (0, 0.5, whoosh(0.12, 400, 1500, 900, 1.5, 0.8)), (0.09, 1, thump(0.25, 260 - 20 * i, 75, 0.06, 2)), (0.09, 1, crackle(0.05, 9, 1400, 8000, 0.004, 1)),
                              (0.09, 0.45, ring(0.2, [860, 1390, 2240], 0.03)), (0.1, 0.4, low(noise(0.25), 1100) * decay(0.25, 0.06))), -13)
    save('queue', mix(1.3, (0, 1, whoosh(1.15, 60, 420, 80, 1.2, 0.5)), (0, 0.7, whoosh(1.15, 160, 950, 200, 1.6, 0.5)), (0.1, 0.3, crackle(0.9, 40, 300, 2500, 0.01, 1))), -13, 0.25)
    save('queue_arme', mix(1.0, (0, 0.6, crackle(0.85, 46, 250, 2400, 0.012, 0.8)), (0, 0.6, whoosh(0.9, 60, 240, 90, 1.5, 0.7))), -23)
    save('souffle', mix(1.7, (0, 1, thump(0.6, 95, 36, 0.2, 2.5)), (0, 1, whoosh(1.4, 90, 700, 130, 0.9, 0.12)), (0.02, 0.5, high(noise(1.2), 1500) * decay(1.2, 0.25, 0.04))), -11, 0.3)
    save('pique', mix(0.9, (0, 0.8, whoosh(0.85, 200, 1700, 2400, 2.5, 0.9)), (0, 0.6, unit(sweep(noise(0.85), curve(0.85, (0, 2600), (1, 900)), 16)) * curve(0.85, (0, 0), (0.85, 1), (1, 0)))), -15, 0.3)
    save('envol', mix(1.2, (0, 1, thump(0.4, 100, 40, 0.13, 2)), (0, 1, whoosh(0.8, 60, 380, 70, 1, 0.3)), (0.02, 0.4, crackle(0.6, 30, 500, 3500))), -14, 0.3)
    save('ecrasement', quake(1.7, 30, 80), -9, 0.3, 1.1)
    # Feu : l'air qui s'embrase d'un coup, un grondement grave, des crépitements.
    for i in (1, 2):
        save(f'feu_tir_{i}', mix(0.9, (0, 0.8, thump(0.3, 150 + 20 * i, 55, 0.08, 2)), (0, 1, whoosh(0.7, 180, 900 + 150 * i, 220, 1.1, 0.16)), (0.03, 0.4, crackle(0.6, 34, 900, 5500, 0.005, 1.2))), -16, 0.25)
        save(f'feu_choc_{i}', mix(1.1, (0, 1.1, thump(0.5, 130 + 15 * i, 42, 0.13, 2.5)), (0, 0.9, band(noise(0.5), 250, 2200) * decay(0.5, 0.11)), (0.02, 0.6, crackle(0.8, 50, 700, 6000, 0.006, 1.5))), -15, 0.25)
    save('inspire', unit(sweep(noise(1.05), curve(1.05, (0, 300), (1, 1500)), 2.2)) * curve(1.05, (0, 0), (0.75, 0.8), (0.95, 1), (1, 0)), -21, 0.2)
    save('etourdi', mix(2.2, (0.45, 1.2, quake(1.5, 34, 60)), (0, 0.5, ring(1.6, [523, 784, 1175, 1760], 0.45, 0.6))), -10, 0.35, 1.2)
    # Béhémoth : tout dans la poitrine.
    for i, k in enumerate([1, 0.9], 1):
        save(f'behemoth_mal_{i}', roar(0.6, [(0, 120 * k), (0.2, 150 * k), (1, 70 * k)], [(0, 0), (0.08, 1), (0.5, 0.7), (1, 0)], beast(1.2 * k), 1, 0.5, 0.7), -15, 0.25)
    save('behemoth_arme', roar(1.1, [(0, 55), (0.6, 100), (1, 135)], [(0, 0), (0.5, 0.6), (0.92, 1), (1, 0)], beast(1.1), 1, 0.6, 0.8), -15, 0.25)
    save('poings', quake(1.6, 34, 90), -9, 0.3, 1.1)
    for i in (1, 2, 3):
        save(f'pas_monstre_{i}', mix(0.8, (0, 1, thump(0.45, 85 + 7 * i, 34, 0.12, 2)), (0, 0.4, low(noise(0.2), 500) * decay(0.2, 0.05)), (0.02, 0.25, crackle(0.35, 14, 500, 3000))), -20, 0.25)
    save('vouivre_mort', mix(3.6, (0, 1, roar(2.6, [(0, 360), (0.2, 420), (0.6, 210), (1, 60)], [(0, 0), (0.05, 1), (0.5, 0.8), (1, 0)], wyvern(0.95), 0.8, trill=0.08)), (2.0, 1.3, quake(1.5, 32))), -10, 0.4, 1.4)
    save('behemoth_mort', mix(3.8, (0, 1, roar(2.8, [(0, 100), (0.2, 125), (0.6, 70), (1, 30)], [(0, 0), (0.05, 1), (0.5, 0.8), (1, 0)], beast(1), 1, 0.5, 0.9)), (2.1, 1.3, quake(1.6, 30))), -10, 0.4, 1.4)


# --- menu, fin de combat -------------------------------------------------------------------------------------------
def horn(f, sec):
    """Cor : harmoniques qui s'ouvrent avec le souffle."""
    t, env = T(sec), curve(sec, (0, 0), (0.08, 1), (0.6, 0.8), (1, 0))
    vibrato = 2 * np.pi * f * t + 0.12 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 2)
    return unit(sum(np.sin(k * vibrato) / k ** 0.9 * env ** (0.6 + 0.35 * k) for k in range(1, 11)))


def interface():
    save('clic', mix(0.12, (0, 0.7, thump(0.06, 420, 260, 0.014)), (0, 0.3, ring(0.1, [1300, 2100], 0.02))), -30, 0.08)
    chord = lambda at, notes, sec: [(at, 0.33, horn(n, sec)) for n in notes]
    save('victoire', mix(4.2, *chord(0, [196, 294], 0.35), *chord(0.34, [196, 294], 0.2), *chord(0.52, [247, 392], 0.5), *chord(1.0, [196, 294, 392, 494, 587], 2.6),
                         (0, 0.8, thump(0.6, 90, 45, 0.2)), (1.0, 1, thump(0.8, 90, 40, 0.3)), (1.0, 0.12, ring(2.5, [784, 1175, 1568], 0.8))), -14, 0.45, 1.6)
    save('defaite', mix(3.8, *chord(0, [147, 220, 294], 0.9), *chord(0.85, [139, 208, 277], 0.9), *chord(1.7, [110, 165, 220, 262], 1.9), (0, 0.8, thump(0.8, 70, 36, 0.3)), (1.7, 1, thump(1, 62, 32, 0.4))), -15, 0.45, 1.6, 1500)


def loot():
    """Un matériau tombe dans le sac : trois petites notes claires sur un bruit de cuir."""
    save('butin', mix(1.1, (0, 0.5, thump(0.12, 210, 110, 0.03)), (0, 0.3, low(noise(0.12), 1600) * decay(0.12, 0.03)), (0.05, 0.5, ring(0.6, [784, 1568], 0.12)), (0.14, 0.5, ring(0.6, [988, 1976], 0.12)), (0.24, 0.6, ring(0.8, [1319, 2637], 0.2))), -20, 0.2)
    blow = lambda at, k: [(at, k, ring(0.5, [1040, 1710, 2630, 3900], 0.09, 0.7)), (at, 0.7 * k, thump(0.12, 300, 120, 0.03, 2))]
    save('forge', mix(1.8, *blow(0, 0.7), *blow(0.26, 0.8), *blow(0.52, 1), (0.6, 0.35, whoosh(0.8, 3000, 5200, 2400, 1.2, 0.1))), -18, 0.3)


def carving():
    """Dépecer : le couteau entre dans la peau, scie, et la chair cède. Puis la gemme : un éclat clair qui monte et reste en l'air."""
    for i in range(1, 4):
        saw = 1 + 0.7 * np.sign(np.sin(2 * np.pi * (30 + 4 * i) * T(0.26)))
        save(f'taille_{i}', mix(0.5, (0, 0.9, thump(0.12, 210 + 20 * i, 80, 0.035, 2)), (0.02, 1, band(noise(0.26), 500 + 80 * i, 3800) * saw * curve(0.26, (0, 0.2), (0.3, 1), (1, 0))), (0.03, 0.35, ring(0.3, [2300 + 170 * i, 3650], 0.05, 0.6)),
                                 (0.16, 0.6, crackle(0.16, 14, 400, 2600, 0.007, 1))), -19, 0.12)
    save('gemme', mix(2.6, *[(0.09 * i, 0.55 + 0.05 * i, ring(1.6 - 0.1 * i, [f, 2 * f, 3.01 * f], 0.42)) for i, f in enumerate([659, 880, 1109, 1319, 1760])], (0.45, 0.35, high(noise(1.2), 6000) * decay(1.2, 0.3, 0.05)), (0, 0.6, thump(0.3, 150, 70, 0.09))), -14, 0.5, 1.4)


def potion():
    """Une gorgée : deux bulles graves qui montent, et un peu de liquide."""
    glug = lambda a, b: unit(np.sin(2 * np.pi * np.cumsum(np.linspace(a, b, len(T(0.13)))) / SR) * np.hanning(len(T(0.13))))
    save('gorgee', mix(0.5, (0, 1, glug(170, 420)), (0.15, 0.7, glug(210, 520)), (0, 0.25, low(noise(0.3), 1400) * decay(0.3, 0.08))), -20, 0.1)


def breaks():
    """Une partie du monstre cède (Vouivre) : corne, membrane, queue."""
    save('casse_cornes', mix(1.4, (0, 1, thump(0.3, 330, 90, 0.05, 3)), (0, 1.3, crackle(0.12, 16, 900, 7000, 0.006, 1)), (0.05, 0.7, ring(0.5, [690, 1130, 1840], 0.06)), (0.09, 0.9, crackle(1.0, 40, 700, 5000, 0.007, 2.2))), -11, 0.3)
    save('casse_ailes', mix(1.3, (0, 1.2, unit(sweep(noise(0.75), curve(0.75, (0, 700), (0.7, 2600), (1, 1500)), 2) * (1 + 0.8 * np.sign(np.sin(2 * np.pi * 46 * T(0.75))))) * curve(0.75, (0, 0.4), (0.6, 1), (1, 0))),
                             (0, 0.8, crackle(0.8, 90, 900, 6500, 0.004, 1)), (0, 0.5, thump(0.3, 150, 60, 0.08, 2))), -12, 0.25)
    save('casse_queue', mix(1.9, (0, 0.8, whoosh(0.16, 500, 2400, 900, 2, 0.8)), (0.1, 1.2, thump(0.4, 200, 55, 0.1, 3)), (0.1, 1, low(noise(0.35), 1300) * decay(0.35, 0.07)), (0.1, 0.8, crackle(0.25, 26, 600, 4500, 0.008, 1.3)),
                             (0.75, 0.8, quake(1.0, 42, 30))), -10, 0.3)


def wounds():
    """Une plaie s'ouvre : la chair cède, puis la braise grésille."""
    save('rupture', mix(1.9, (0, 0.8, whoosh(0.12, 500, 4200, 900, 2, 0.85)), (0.05, 1.3, thump(0.6, 170, 38, 0.18, 3)), (0.05, 0.9, high(noise(0.08), 1400) * decay(0.08, 0.012)),
                        (0.06, 1.0, low(noise(0.5), 900) * decay(0.5, 0.09)), (0.08, 0.9, crackle(0.9, 70, 500, 5200, 0.012, 1.6)), (0.06, 0.3, ring(1.2, [587, 880, 1175, 1760], 0.35, 0.6))), -11, wet=0.3)
    save('plaie', mix(1.3, (0, 1, whoosh(0.14, 700, 3200, 1100, 2, 0.8)), (0.08, 1.1, thump(0.3, 240, 70, 0.07, 3)), (0.08, 0.9, crackle(0.22, 30, 500, 3800, 0.008, 1.2)),
                             (0.14, 0.7, high(noise(1.0), 2600) * decay(1.0, 0.28, 0.02)), (0.14, 0.5, crackle(1.0, 55, 1800, 8000, 0.004, 1.6))), -12, 0.25)


def spells():
    """Sorts des chasseurs (content/spells.ts)."""
    throat = [([(0, 480), (0.3, 900), (1, 520)], 4, 1), ([(0, 1300), (0.3, 2100), (1, 1500)], 6, 0.7), ([(0, 2900), (1, 3300)], 5, 0.3)]
    save('rugissement', mix(1.9, (0, 0.35, whoosh(0.35, 300, 1200, 1800, 2, 0.95)), (0.3, 1, roar(1.3, [(0, 150), (0.15, 235), (0.6, 205), (1, 95)], [(0, 0), (0.05, 1), (0.6, 0.9), (1, 0)], throat, 0.9, 0.4, 0.6)),
                            (0.3, 0.6, thump(0.5, 130, 45, 0.16, 2)), (0.32, 0.35, whoosh(1.0, 200, 1100, 180, 1.1, 0.12))), -13, 0.4, 1.3)
    save('ecailles', mix(1.0, (0, 0.8, crackle(0.4, 34, 1400, 7000, 0.004, 0.9)), (0.05, 0.5, ring(0.8, [587, 880, 1320, 1975], 0.22, 0.6)), (0.32, 0.6, thump(0.15, 230, 110, 0.04))), -20)
    save('ecailles_choc', mix(1.3, (0, 1, thump(0.35, 210, 70, 0.09, 2)), (0, 1, crackle(0.7, 60, 1200, 8000, 0.005, 2)), (0, 0.6, ring(1.1, [880, 1320, 1975, 2640], 0.3, 0.7))), -14, 0.3)
    save('bond', mix(1.1, (0, 0.6, thump(0.2, 150, 60, 0.05)), (0, 1, whoosh(0.45, 90, 520, 130, 1.2, 0.4)), (0.36, 0.7, whoosh(0.4, 90, 420, 110, 1.2, 0.4)), (0.76, 0.7, thump(0.2, 130, 58, 0.05)), (0.77, 0.3, crackle(0.2, 10, 900, 4000))), -19, 0.2)


def bow():
    """L'arc : le bois qui se tend, la corde qui claque, le trait lourd. Et le galop de la Vouivre."""
    save('bande', mix(0.45, (0, 0.6, crackle(0.38, 26, 500, 2600, 0.006, 0.9)), (0, 0.5, unit(sweep(noise(0.4), curve(0.4, (0, 380), (1, 900)), 9)) * curve(0.4, (0, 0), (0.6, 0.8), (1, 0)))), -29)
    save('corde_lourde', mix(1.0, (0, 1.1, thump(0.4, 240, 74, 0.11, 2.5)), (0, 0.6, ring(0.6, [148, 297, 450, 742, 1190], 0.12, 0.8)), (0, 0.8, high(noise(0.05), 1500) * decay(0.05, 0.009)), (0.01, 1, whoosh(0.7, 1200, 2300, 300, 1.8, 0.15, 0.3))), -14, 0.3)
    save('galop', mix(0.8, (0, 1, thump(0.45, 105, 36, 0.13, 2.5)), (0.07, 0.8, thump(0.4, 95, 34, 0.11, 2)), (0, 0.6, crackle(0.5, 30, 400, 3200, 0.009, 1.4)), (0, 0.4, low(noise(0.4), 700) * decay(0.4, 0.09))), -14, 0.25)


def rec(name, rate=1.0, start=0.0, sec=None):
    """Un vrai enregistrement (tools/sons/sources). rate < 1 : plus grave et plus long. start, sec : l'extrait, en secondes d'origine."""
    path = next((Path(__file__).parent / 'sources').glob(name + '.*'))
    x, sr = sf.read(path)
    x = x.mean(axis=1) if x.ndim > 1 else x
    x = x[int(start * sr):None if sec is None else int((start + sec) * sr)]
    x = np.interp(np.arange(0, len(x) - 1, rate * sr / SR), np.arange(len(x)), x)
    edge = min(len(x) // 4, int(0.004 * SR))
    x[-edge:] *= np.linspace(1, 0, edge)
    return unit(x)


def burning():
    """Le souffle de feu calculé : un grondement qui dure."""
    burn = curve(1.75, (0, 0), (0.05, 1), (0.8, 0.95), (1, 0))
    return mix(1.9, (0, 1, unit(band(noise(1.75), 180, 1300) * (1 + 0.4 * low(noise(1.75), 18) / 0.03).clip(0.3, 1.8)) * burn), (0, 0.45, unit(high(noise(1.75), 2200)) * burn ** 2),
                        (0, 0.5, crackle(1.7, 120, 700, 6000, 0.006, 1)), (0, 0.8, thump(0.4, 120, 50, 0.12, 2)))


def shriek():
    """Le cri perçant de la Vouivre, calculé : il reste derrière le vrai rugissement."""
    wyvern = lambda k: [([(0, 700 * k), (0.3, 1250 * k), (0.8, 1000 * k), (1, 600 * k)], 5, 1), ([(0, 1700 * k), (0.3, 2700 * k), (1, 1900 * k)], 7, 0.8),
                        ([(0, 3200), (1, 3900)], 5, 0.35)]
    return mix(2.4, (0, 1, roar(2.1, [(0, 190), (0.15, 330), (0.55, 300), (1, 130)], [(0, 0), (0.08, 0.9), (0.6, 1), (1, 0)], wyvern(1), trill=0.05)),
                            (0.05, 0.5, roar(1.9, [(0, 420), (0.2, 780), (0.6, 690), (1, 300)], [(0, 0), (0.12, 0.8), (0.6, 0.9), (1, 0)], wyvern(1.35), 0.4, 0.5, 0.2)))


def recorded():
    """Lames et cheval : de vrais enregistrements. Une lame coupe par ses AIGUS (2 à 6 kHz) : un choc fait de graves sonne comme une masse."""
    def soft(x): return low(x, 6500)  # les aigus extrêmes fatiguent l'oreille, coup après coup
    # Épée et lames : le même vrai coup d'épée (choix de l'utilisateur), plus rapide pour les lames. Son pic est à 0,19 s dans l'original.
    # Dans le vide, sans son corps : seulement l'air et le fil. Le pic tombe à 0,25 s (épée), 0,10 (lames), 0,17 (lance) : voir SWING dans sons.ts.
    blow = lambda rate: rec('sword-sound-2', rate, 0.12, 0.6)
    for i, k in enumerate((1, 1.07, 0.94), 1):
        save(f'air_epee_{i}', mix(0.8, (0.25 - 0.07 / k, 1, high(blow(k), 900))), -26, 0.1)
        save(f'air_lames_{i}', mix(0.5, (0.1 - 0.07 / (1.45 * k), 1, high(blow(1.45 * k), 900))), -29, 0.08)
    for i, k in enumerate((1, 1.07), 1):
        save(f'air_lance_{i}', mix(0.6, (0.17 - 0.07 / (0.95 * k), 1, high(blow(0.95 * k), 900))), -27, 0.08)
    # Lame dans la chair : l'attaque franche du fil, la coupe, puis l'humide. Le choc sourd reste loin derrière.
    clean = lambda x: high(x, 260)
    hit = lambda rate: rec('sword-sound-2', rate, 0.15, 0.55)
    for i, (k, wet) in enumerate([(1, 'squish-3'), (1.07, 'squish-1'), (0.94, 'squish-5')], 1):
        save(f'touche_{i}', mix(0.6, (0, 1, hit(k)), (0.02, 0.25, clean(rec(wet, 1.05)))), -18, 0.08)
        save(f'touche_lames_{i}', mix(0.4, (0, 1, hit(1.45 * k)), (0.015, 0.2, clean(rec(wet, 1.3)))), -20, 0.06)
    for i, (k, wet) in enumerate([(0.78, 'squish-1'), (0.72, 'squish-3')], 1):  # le gros coup : plus lent, plus grave, avec du poids
        save(f'touche_lourd_{i}', mix(0.9, (0, 1, hit(k)), (0.03, 0.4, clean(rec(wet, 0.75))), (0, 0.3, thump(0.25, 170, 70, 0.06))), -13, 0.12)
    for i, k in enumerate((1, 1.07, 0.94), 1):  # lance (choix de l'utilisateur) : le même coup, bref et grave, avec du poids
        stab = rec('sword-sound-2', 0.95 * k, 0.12, 0.4)
        stab = stab * np.exp(-np.maximum(0, np.arange(len(stab)) / SR - 0.12) / 0.08)
        save(f'touche_lance_{i}', mix(0.6, (0, 1, stab[int(0.03 * SR):]), (0.05, 0.6, clean(rec('chop', 0.84 * k, 0.02))), (0.05, 0.4, thump(0.2, 160, 75, 0.05))), -18, 0.08)
    for i, wet in enumerate(['squish-4', 'squish-5'], 1):  # pointe : très court, puis la chair
        save(f'touche_pique_{i}', mix(0.35, (0, 1, clean(rec('chop', 1.25 + 0.1 * i, 0.02))), (0, 0.8, soft(rec('knifeSlice', 1.2, 0.17, 0.1))), (0.02, 0.35, clean(rec(wet, 1.2, 0.08))),
                                      (0, 0.12, thump(0.1, 240, 110, 0.025))), -19, 0.08)
    # Arc : la corde calculée claque, le vrai trait siffle derrière.
    for i, (f, at) in enumerate([(172, 0.62), (188, 2.22), (160, 2.73)], 1):
        twang = mix(0.55, (0, 0.9, thump(0.2, f * 1.9, f, 0.05, 2)), (0, 0.55, ring(0.35, [f * 2, f * 4.02, f * 6.1, f * 9], 0.06, 0.7)), (0, 0.6, high(noise(0.03), 1800) * decay(0.03, 0.006)), (0.01, 0.7, whoosh(0.3, 1900, 2600, 800, 2.4, 0.2, 0.2)))
        save(f'corde_{i}', mix(0.8, (0, 0.55, unit(twang)), (0, 0.9, rec('arrow-2', 0.92, at, 0.42))), -20, 0.15)
    # Dragons : vrai battement d'ailes agrandi, vrai feu qui crépite sur notre souffle, vrai rugissement.
    for i, k in enumerate((1, 1.07), 1):
        save(f'aile_{i}', mix(1, (0, 1, rec('wing_flap-2', 0.55 * k)), (0.05, 0.35, rec('whoosh-slow-soft', 0.8 * k)), (0.15, 0.4, thump(0.3, 95, 45, 0.08))), -18, 0.1)
    save('flammes', mix(2.2, (0, 0.8, unit(burning())), (0, 0.8, unit(high(rec('campfire-3', 0.8, 0, 1.75), 900)))), -13, 0.1)
    def throat(rate): # l'enregistrement a un sifflement vers 9 kHz : on ne garde que la gorge
        return low(low(high(rec('roar-1', rate, 0, 2.2), 70), 5200), 7000)
    growl = lambda rate: low(high(rec('roar-5', rate), 90), 5200)
    save('vouivre_cri', mix(3, (0, 1, throat(0.95)), (0.05, 0.35, hall(unit(shriek()), 1.4, 0.4))), -13, 0.25, 1.2)
    save('vouivre_rage', mix(3.2, (0, 1, throat(0.88)), (0.05, 0.35, hall(unit(shriek()), 1.4, 0.4))), -10, 0.3, 1.4)
    save('behemoth_cri', throat(0.72), -12, 0.3, 1.4)
    for i, k in enumerate((1, 1.1), 1):
        save(f'vouivre_grogne_{i}', growl(0.95 * k), -19, 0.15)
        save(f'behemoth_grogne_{i}', growl(0.72 * k), -18, 0.15)
    # Le cheval : un vrai hennissement, et des sabots de bruiteur (bois et pierre). « Ta-ca-da », puis un silence : un cycle de galop dure 0,46 s.
    save('hennit', rec('horse-1'), -25, 0.15)
    woods, stones = ['impactWood_light_000', 'impactWood_light_002', 'impactWood_light_004'], ['footstep_concrete_001', 'footstep_concrete_002', 'footstep_concrete_004']
    def hoof(k, p):
        knock = rec(woods[k % 3], 1.9 * p)
        return mix(0.13, (0, 1, high(knock * np.exp(-np.arange(len(knock)) / (0.03 * SR)), 300)), (0, 0.45, high(rec(stones[k % 3], 1.5 * p), 300)))
    for i, p in enumerate((1.0, 1.06, 0.95), 1):
        save(f'sabots_trot_{i}', mix(0.2, (0, 1, hoof(i, p)), (0.022, 0.4, hoof(i + 1, p * 1.12))), -29, 0.05)
        save(f'sabots_galop_{i}', mix(0.42, (0, 0.65, hoof(i, p * 1.08)), (0.1, 0.75, hoof(i + 1, p * 1.16)), (0.19, 1, hoof(i + 2, p * 0.94))), -27, 0.05)


def falls():
    """Projeté puis à terre, faux pas, souffle court."""
    save('chute', mix(1.1, (0, 1.1, thump(0.45, 105, 40, 0.13, 2.4)), (0.13, 0.5, thump(0.3, 100, 46, 0.07)), (0, 0.5, low(noise(0.4), 900) * decay(0.4, 0.08)), (0.01, 0.45, crackle(0.6, 34, 700, 4200))), -15, 0.2)
    save('faux_pas', mix(0.8, (0, 0.6, band(noise(0.3), 350, 1600) * curve(0.3, (0, 0), (0.4, 1), (1, 0))), (0.24, 0.9, thump(0.28, 125, 55, 0.07, 1.8)), (0.25, 0.4, crackle(0.35, 16, 700, 3600))), -19, 0.1)
    def breath(sec, a, b): return unit(band(noise(sec), a, b, 1) * curve(sec, (0, 0), (0.35, 1), (0.7, 0.55), (1, 0)) ** 1.4)
    save('essouffle', mix(1.0, (0, 0.55, breath(0.2, 1300, 3400)), (0.22, 1, breath(0.26, 500, 1900)), (0.5, 0.5, breath(0.2, 1300, 3400)), (0.72, 0.9, breath(0.27, 480, 1800))), -21, 0.1)


def voices():
    """Voix de sept familles de monstres : mêmes cris et mêmes niveaux que la Vouivre, chaque famille sa matière."""
    # (durée sèche, hauteur relative, enveloppe, niveau, écho)
    hit = [(0, 0), (0.07, 1), (0.5, 0.7), (1, 0)]
    growl = [(0, 0), (0.16, 1), (0.7, 0.8), (1, 0)]
    shapes = {
        'cri': (1.4, [(0, 0.75), (0.15, 1.2), (0.6, 1.1), (1, 0.65)], [(0, 0), (0.07, 0.9), (0.6, 1), (1, 0)], -11, 0.5),
        'grogne_1': (0.55, [(0, 0.55), (0.4, 0.7), (1, 0.48)], growl, -18, 0.3),
        'grogne_2': (0.55, [(0, 0.62), (0.4, 0.78), (1, 0.52)], growl, -18, 0.3),
        'mal_1': (0.36, [(0, 1.2), (0.2, 1.45), (1, 0.75)], hit, -16, 0.22),
        'mal_2': (0.36, [(0, 1.34), (0.2, 1.62), (1, 0.84)], hit, -16, 0.22),
        'mort': (1.85, [(0, 1.15), (0.2, 1.25), (0.6, 0.75), (1, 0.32)], [(0, 0), (0.05, 1), (0.5, 0.75), (1, 0)], -10, 0.55),
        'rage': (1.9, [(0, 0.6), (0.12, 1.0), (0.5, 1.4), (0.8, 1.1), (1, 0.55)], [(0, 0), (0.06, 1), (0.75, 1), (1, 0)], -9, 0.5),
    }
    sine = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
    am = lambda sec, rate: 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(np.broadcast_to(rate, int(sec * SR))) / SR)

    def insecte(sec, pitch, env):
        p, e = curve(sec, *pitch), curve(sec, *env)
        clicks = np.zeros(len(p))
        at = 0.0
        while at < sec - 0.02:  # cliquetis des mandibules, jamais tout à fait régulier
            i = int(at * SR)
            n = noise(0.009) * decay(0.009, 0.0016, 0.0002)
            clicks[i:i + len(n)] += n[:len(clicks) - i] * rng.uniform(0.5, 1)
            at += rng.uniform(0.7, 1.3) / (34 * p[i])
        clicks = drive(unit(band(clicks, 1800, 7000)), 4)  # écrêtées : sinon les pointes dépassent celles de la Vouivre
        saw = 2 * ((np.cumsum(4300 * p ** 0.35) / SR) % 1) - 1
        chirp = unit(band(saw, 3000, 9000)) * am(sec, 75 * p ** 0.5) ** 3 * (0.35 + 0.65 * am(sec, 9) ** 0.5)
        return (0.8 * clicks + 0.75 * chirp) * e

    def oiseau(sec, pitch, env):
        f = 2100 * curve(sec, *pitch) ** 0.7 * (1 + 0.11 * np.sin(2 * np.pi * 17 * T(sec)) * curve(sec, (0, 0.2), (0.35, 1), (1, 1)))
        tone = sine(f) + 0.45 * sine(2 * f) + 0.2 * sine(3 * f) + 0.3 * sine(f * 1.007)
        return drive(unit(tone) + 0.07 * band(noise(sec), 2000, 7000), 1.8) * curve(sec, *env) * (0.7 + 0.3 * am(sec, 34))

    def serpent(sec, pitch, env):
        p, e = curve(sec, *pitch) ** 0.45, curve(sec, *env)
        hiss = unit(sweep(noise(sec), 2500 * p, 1.6)) + 0.6 * unit(band(noise(sec), 3500, 7500))
        throat = unit(sweep(noise(sec), 520 * p, 3)) * am(sec, 23)
        return (hiss + 0.4 * throat) * e

    def fauve(sec, pitch, env):
        p = curve(sec, *pitch)
        points = [(x, 150 * v) for x, v in pitch]
        jaws = [([(0, 380), (0.3, 720), (1, 420)], 3.5, 1), ([(0, 950), (0.3, 1500), (1, 900)], 4.5, 0.6), ([(0, 2500), (1, 2100)], 4, 0.16)]
        voice = roar(sec, points, env, jaws, 0.9, 0.55, 0.55)
        return voice * (0.55 + 0.45 * am(sec, 26 * p ** 0.3))  # le ronflement du fauve

    def geant(sec, pitch, env):
        f = 98 * curve(sec, *pitch) ** 0.6 * (1 + 0.018 * np.sin(2 * np.pi * 5 * T(sec)) + 0.012 * unit(low(noise(sec), 9)))
        phase = np.cumsum(f) / SR
        source = low(2 * (phase % 1) - 1 + 0.4 * (2 * ((phase * 1.006 + 0.4) % 1) - 1), 2200, 1) + 0.04 * noise(sec)
        vowel = [([(0, 330), (0.3, 640), (1, 380)], 6, 1), ([(0, 800), (0.3, 1080), (1, 760)], 9, 0.6), ([(0, 2500), (1, 2400)], 12, 0.12)]  # « ô-â-o »
        out = sum(g * unit(sweep(source, curve(sec, *pts), q)) for pts, q, g in vowel)
        return drive(unit(out + 0.3 * sine(f)), 1.4) * curve(sec, *env)

    def pierre(sec, pitch, env):
        p, e = curve(sec, *pitch), curve(sec, *env)
        grain = np.abs(low(noise(sec), 38))
        grain = (grain / (grain.mean() + 1e-9)).clip(0, 3.5)  # la roche accroche puis lâche
        scrape = unit(sweep(noise(sec), 620 * p ** 0.6 * (1 + 0.25 * unit(low(noise(sec), 12))), 1.3) * grain)
        grit = unit(band(noise(sec), 1500, 5000) * grain)
        rumble = unit(band(noise(sec), 70, 260)) * (0.6 + 0.4 * am(sec, 13))
        stones = crackle(sec, int(45 * sec) + 8, 500, 3800, 0.008, 1.0)
        return (scrape + 0.45 * grit + 0.6 * rumble + 0.55 * stones) * e

    def spectre(sec, pitch, env):
        p = curve(sec, *pitch) ** 0.5
        e = curve(sec, *env) ** 1.3
        hollow = unit(sweep(noise(sec), 760 * p, 14)) + 0.6 * unit(sweep(noise(sec), 1140 * p, 18)) + 0.12 * unit(band(noise(sec), 1500, 5000))
        f = 520 * p * (1 + 0.025 * np.sin(2 * np.pi * 5.5 * T(sec)))
        wail = sine(f) + 0.4 * sine(f * 1.5 * 1.004) + 0.2 * sine(f * 2.01)
        return (hollow + 0.55 * unit(wail) * curve(sec, (0, 0.3), (0.4, 1), (1, 0.6))) * e

    for make, wet, dark in [(insecte, 0.16, 5500), (oiseau, 0.22, 5000), (serpent, 0.2, 4000), (fauve, 0.2, 2600),
                            (geant, 0.22, 2200), (pierre, 0.18, 2200), (spectre, 0.42, 3000)]:
        for kind, (sec, pitch, env, level, tail) in shapes.items():
            save(f'{make.__name__}_{kind}', make(sec, pitch, env), level, wet, tail, dark)


if __name__ == '__main__':
    folder, only = Path(sys.argv[1]), sys.argv[2:]
    folder.mkdir(parents=True, exist_ok=True)
    groups = (hunters, monsters, interface, breaks, spells, bow, loot, potion, falls, wounds, voices, carving, recorded)
    if only == ['recorded']: groups = (recorded,)  # les vrais enregistrements seuls : 2 s au lieu de 30
    for group in groups: group()  # un nouveau groupe va à la fin : le hasard des autres ne change pas
    for name, x in OUT.items():
        if only and only != ['recorded'] and name not in only: continue
        if not np.isfinite(x).all(): raise SystemExit(f'{name} : valeurs invalides')
        sf.write(folder / f'{name}.ogg', x.astype(np.float32), SR, format='OGG', subtype='VORBIS')
    total = sum(f.stat().st_size for f in folder.glob('*.ogg'))
    print(f'{len(OUT)} sons, {total / 1024:.0f} Ko, {sum(len(x) for x in OUT.values()) / SR:.0f} s')
