// Sons synthétisés (Web Audio) : aucun fichier. Premiers jets.
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
export const sound = { on: true };

function audio(): AudioContext | null {
  if (!sound.on) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function envelope(a: AudioContext, gain: number, seconds: number): GainNode {
  const g = a.createGain();
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + seconds);
  g.connect(a.destination);
  return g;
}

function tone(from: number, to: number, seconds: number, gain: number, type: OscillatorType = 'sine'): void {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, a.currentTime);
  o.frequency.exponentialRampToValueAtTime(to, a.currentTime + seconds);
  o.connect(envelope(a, gain, seconds));
  o.start();
  o.stop(a.currentTime + seconds);
}

function hiss(cutoff: number, seconds: number, gain: number): void {
  const a = audio();
  if (!a) return;
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = a.createBufferSource();
  source.buffer = noise;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  source.connect(filter).connect(envelope(a, gain, seconds));
  source.start();
  source.stop(a.currentTime + seconds);
}

export const sfx = {
  swing: () => hiss(2200, 0.12, 0.12),
  roll: () => hiss(700, 0.25, 0.18),
  hit: (heavy: boolean) => { hiss(heavy ? 1400 : 2600, heavy ? 0.22 : 0.1, 0.35); tone(heavy ? 130 : 220, 40, heavy ? 0.25 : 0.12, 0.35, 'triangle'); },
  warn: () => tone(150, 210, 0.35, 0.18, 'sawtooth'),
  impact: () => { hiss(500, 0.3, 0.3); tone(90, 35, 0.3, 0.35); },
  hurt: () => { tone(300, 60, 0.3, 0.3, 'square'); hiss(900, 0.2, 0.25); },
  wall: () => { hiss(300, 0.6, 0.5); tone(70, 30, 0.5, 0.4); },
};
