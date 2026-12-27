// Bruitages et musique. Fichiers : sons/ (tools/sons/bruitages.py) et musique/ (déposer un fichier suffit).
import type { Chasseur } from './chasseur.ts';
import { FELLED, SLAYER } from '../../../shared/src/content/weapon.ts';
import { ticks } from '../../../shared/src/math.ts';
import { chargeLevel, moveOf, swinging } from '../../../shared/src/slayer.ts';

const files = import.meta.glob<string>(['./sons/*.ogg', '!./sons/{insecte,oiseau,serpent,fauve,geant,pierre,spectre}_*.ogg'], { eager: true, query: '?inline', import: 'default' });
/** Les voix des monstres : téléchargées quand l'un d'eux arrive. */
const voices = import.meta.glob<string>('./sons/{insecte,oiseau,serpent,fauve,geant,pierre,spectre}_*.ogg', { eager: true, query: '?url', import: 'default' });
const tracks = Object.values(import.meta.glob<string>('./musique/*.{ogg,mp3,m4a}', { eager: true, query: '?url', import: 'default' }));

export interface Spot { x: number; z: number }
export interface Options { at?: Spot; gain?: number; skip?: number; rate?: number } // skip : secondes passées au début du son

const NAMES: Record<string, string[]> = {}; // « touche » -> ses variantes touche_1, touche_2…
for (const path of [...Object.keys(files), ...Object.keys(voices)]) {
  const full = path.slice(path.lastIndexOf('/') + 1, -4);
  (NAMES[full] ??= []).push(full);
  const family = full.replace(/_\d$/, '');
  if (family !== full) (NAMES[family] ??= []).push(full);
}

export function createSound() {
  const saved = (key: string, fallback: number) => {
    try { return Number(localStorage.getItem(key) ?? fallback); } catch { return fallback; } // stockage interdit dans certains cadres
  };
  const volume = { bruits: saved('bruits', 0.8), musique: saved('musique', 0.5) };
  let muted = false;
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  const master = ctx.createDynamicsCompressor(); // plusieurs gros chocs ensemble ne saturent pas
  master.threshold.value = -10;
  master.ratio.value = 6;
  master.attack.value = 0.002;
  master.connect(ctx.destination);
  const effects = ctx.createGain();
  effects.connect(master);
  const buffers = new Map<string, AudioBuffer>();
  const ready = Promise.all(Object.entries(files).map(async ([path, url]) => {
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    buffers.set(path.slice(path.lastIndexOf('/') + 1, -4), await ctx.decodeAudioData(bytes.buffer));
  })).catch((e: unknown) => console.error('sons illisibles', e)); // le jeu reste jouable sans son

  /** Va chercher la voix d'une famille, une seule fois. Tant qu'elle n'est pas là, le monstre se tait. */
  const asked = new Set<string>();
  async function learn(family: string): Promise<void> {
    if (asked.has(family)) return;
    asked.add(family);
    await Promise.all(Object.entries(voices).filter(([path]) => path.includes(`/${family}_`)).map(async ([path, url]) => {
      buffers.set(path.slice(path.lastIndexOf('/') + 1, -4), await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()));
    })).catch((e: unknown) => { asked.delete(family); console.error('voix illisible', family, e); });
  }

  // La musique passe par une balise audio : elle est lue au fil de l'eau, sans attendre les 3 Mo.
  const music = tracks.length ? new Audio(tracks[0]) : null;
  if (music) { music.loop = true; music.preload = 'auto'; }
  let duck = 1; // baissée dans les menus et sous les fanfares
  const levels = () => {
    effects.gain.value = muted ? 0 : volume.bruits ** 2; // l'oreille n'est pas linéaire
    if (music) music.volume = muted ? 0 : Math.min(1, 0.95 * volume.musique ** 2 * duck);
  };
  levels();

  // Le navigateur n'autorise le son qu'après un premier geste.
  const wake = () => {
    void ctx.resume();
    if (music?.paused && volume.musique > 0) void music.play().catch(() => {});
  };
  for (const type of ['pointerup', 'keydown'] as const) addEventListener(type, wake, { capture: true });

  let ear: Spot = { x: 0, z: 0 };
  let right = { x: 1, z: 0 }; // la droite de l'écran, sur le sol
  const latest = new Map<string, number>();
  const played: string[] = []; // pour les mesures

  function play(name: string, { at, gain = 1, skip = 0, rate = 1 }: Options = {}): void {
    const options = NAMES[name];
    if (!options) throw new Error(`son absent : ${name}`);
    played.push(name);
    if (played.length > 5000) played.splice(0, 2500);
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (latest.get(name) ?? -1) < 0.03) return; // deux fois le même au même instant : juste plus fort, inutile
    latest.set(name, now);
    const buffer = buffers.get(options[Math.floor(Math.random() * options.length)]);
    if (!buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate * (0.96 + Math.random() * 0.08); // jamais deux fois exactement pareil
    const level = ctx.createGain();
    const [dx, dz] = at ? [at.x - ear.x, at.z - ear.z] : [0, 0];
    const loud = gain / (1 + (Math.hypot(dx, dz) / 22) ** 2);
    if (skip) { level.gain.setValueAtTime(0, now); level.gain.linearRampToValueAtTime(loud, now + 0.012); } else level.gain.value = loud;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.7, Math.min(0.7, (dx * right.x + dz * right.z) / 22));
    source.connect(level).connect(pan).connect(effects);
    source.start(now, skip);
  }

  return {
    ready, play, played, volume, learn, has: (name: string) => Boolean(NAMES[name]),
    listen(at: Spot, yaw: number) { ear = at; right = { x: Math.cos(yaw), z: -Math.sin(yaw) }; },
    set(which: 'bruits' | 'musique', value: number) {
      volume[which] = value;
      try { localStorage.setItem(which, String(value)); } catch { /* le réglage ne sera pas retenu */ }
      levels();
      wake();
    },
    mute() { muted = !muted; levels(); return muted; },
    calm(on: boolean) { duck = on ? 0.6 : 1; levels(); },
    get debug() { return { state: ctx.state, buffers: buffers.size, music: music ? { paused: music.paused, time: music.currentTime, volume: music.volume } : null }; },
  };
}
export type Sound = ReturnType<typeof createSound>;

const SWING: Record<string, [string, number]> = { epee: ['air_epee', 0.17], lames: ['air_lames', 0.05], lance: ['air_lance', 0.1], arc: ['corde', 0] };
const STRIDE = 1.9; // mètres entre deux pas
const HOOVES = [2.8, 6.9]; // m : un battement de trot ; tout un cycle de galop (« tacada » puis un silence)

/** Les sons d'un chasseur, déduits de ce qui a changé dans son état : valable pour soi comme pour un allié. */
export function heroSounds(sound: Sound, hero: Chasseur, volume = 1): () => void {
  let before = { ...hero.h, hit: -1, level: 0, stage: hero.h.steed?.stage };
  let walked = 0;
  return () => {
    const h = hero.h;
    const at = { x: hero.pos.x, z: hero.pos.z };
    const say = (name: string, more: Options = {}) => sound.play(name, { at, ...more, gain: (more.gain ?? 1) * volume });
    const hit = swinging(h);
    const level = h.action === 'attack' && h.charge > 0 ? chargeLevel(h) : 0;
    const began = h.action !== before.action;
    if (h.drawn && !before.drawn) say('degaine');
    if (began && h.action === 'sheathe') say('range');
    if (h.action === 'roll' && (began || h.t < before.t)) say('roulade', { rate: h.tired ? 0.88 : 1 });
    if (h.action === 'stumble' && (began || h.t < before.t)) say('faux_pas');
    if (began && h.action === 'winded') say('essouffle');
    if (h.action === 'felled' && h.t >= ticks(FELLED.flyMs) && (before.action !== 'felled' || before.t < ticks(FELLED.flyMs))) say('chute');
    if (began && h.action === 'guard') say('ecu');
    if (began && h.action === 'reload') say('range', { rate: 1.3 });
    if (h.action === 'reload' && h.t === ticks(560)) say('taille', { rate: 1.5, gain: 0.5 });
    if (began && before.action === 'reload' && h.quiver?.left && h.action !== 'roll') say('degaine', { rate: 1.35 });
    if (hit >= 0 && (hit !== before.hit || h.move !== before.move)) {
      const [name, skip] = SWING[hero.weapon.id];
      if (h.move === hero.weapon.tackle?.move) say('epaule');
      else if (moveOf(h)?.arrows?.bore) { say('corde_lourde', { rate: 0.6, gain: 1.6 }); say('air_epee', { skip: 0.17, rate: 0.6, gain: 1.3 }); }
      else if (moveOf(h)?.arrows?.pierce! > 1 || moveOf(h)?.arrows?.marks) say('corde_lourde');
      else if (h.move === 'counter3' || moveOf(h)?.pierces) say(name, { skip, rate: 0.78, gain: 1.4 });
      else say(name, { skip, rate: level ? 1 - 0.06 * level : 1, gain: 1 + 0.2 * level });
    }
    if (level > before.level && moveOf(h)?.charges) say(`charge_${level}`);
    const armed = moveOf(h)?.arrows?.bore ? ticks(moveOf(h)!.windup) : 0; // la baliste s'arme en trois crans
    for (const i of [1, 2, 3]) if (armed && h.t === Math.floor((armed * i) / 3.2)) say(`charge_${i}`, { rate: 0.8 });
    if (moveOf(h)?.arrows && (h.move !== before.move || h.t < before.t)) say('bande');
    if (h.fury && !before.fury) say('elan', { rate: 1.15 });
    if (began && h.action === 'cast') say('rugissement');
    if (began && h.action === 'vault') say('bond');
    if (h.action === 'drink' && Math.floor(h.t / 36) !== (before.action === 'drink' ? Math.floor(before.t / 36) : -1) && h.t < 110) say('gorgee');
    if (h.action === 'carve' && [0, 1, 2].some((i) => h.t === ticks(480 + 330 * i))) say('taille');
    if (h.shell > before.shell) say('ecailles');
    else if (h.shell && h.hp < before.hp) say('ecailles_choc'); // elles encaissent une part du coup
    if (h.riposte > before.riposte) say('parfaite');
    if (before.action === 'dead' && began && h.hp < SLAYER.hp) say('releve');
    if (h.action === 'dead' && began) say('a_terre');
    else if ((h.action === 'hurt' || h.action === 'felled') && (began || h.t < before.t)) say(hero.weapon.guard && h.stamina <= 0 ? 'brisee' : 'blesse');
    else if (h.slide > before.slide) say('bloque');
    else if (h.hp < before.hp && h.action === 'attack') say(hero.weapon.guard ? 'bloque' : 'encaisse');
    const stage = h.steed?.stage;
    if (stage === 'come' && before.stage !== 'come') say('hennit');
    const on = stage === 'ride';
    const moved = Math.hypot(h.x - before.x, h.y - before.y);
    if ((h.action === 'idle' || h.action === 'sheathe' || h.action === 'guard' || h.action === 'drink') && moved < 1) walked += moved;
    const quick = on && h.steed!.speed > 12;
    if (walked > (on ? HOOVES[Number(quick)] : STRIDE)) { walked = 0; say(on ? (quick ? 'sabots_galop' : 'sabots_trot') : 'pas'); }
    before = { ...h, hit, level, stage };
  };
}
