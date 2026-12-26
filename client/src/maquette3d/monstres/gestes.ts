// Des attaques toutes prêtes pour les monstres de ce dossier : ce qui blesse, ce qu'on voit, ce qu'on entend. Les temps viennent de leur fiche.
// Deux attaques d'un même monstre ne doivent jamais se ressembler : varier le geste, et la couleur (`color`, `flame`).
import * as THREE from 'three';
import type { Monstre } from '../../../../shared/src/content/monstres/base.ts';
import type { BossAttack } from '../../../../shared/src/content/bosses.ts';
import { type Flame, flameHue } from '../flammes.ts';
import { type Broken, type Disc, type Look, type Part, along, jet } from '../foes.ts';
import { type Cue, type Point, type Stage, bone, flat, heading, mouth, sweep } from '../signatures.ts';
import type { Volumes } from '../volumes.ts';

export type { Flame };
type Discs = Look['discs'];
type Sound = Look['sounds'][number];

export const DUST = 0xb09a7c;
export const STONE = 0x7d7160;
export const BLOOD = 0xff3b2a;

// ------------------------------------------------------------ ce qui blesse (mètres à l'échelle du modèle)
/** Le long de ces os. */
export const bones = (points: Point[], r: number): Discs => (root, s) => along(root, points, r, s);
/** Au sol devant lui, à z (et x vers sa gauche). */
export const front = (z: number, r: number, x = 0): Discs => (root, s) => { const p = root.localToWorld(new THREE.Vector3(x, 0, z)); return [{ x: p.x, z: p.z, r: r * s }]; };
/** Tout autour de lui. */
export const around = (r: number): Discs => (root, s) => [{ x: root.position.x, z: root.position.z, r: r * s }];
/** Au sol sous cet os. */
export const under = (name: string, r: number, y = 0): Discs => (root, s) => { const p = root.getObjectByName(name)!.localToWorld(new THREE.Vector3(0, y, 0)); return [{ x: p.x, z: p.z, r: r * s }]; };
export const both = (...all: Discs[]): Discs => (...args) => all.flatMap((f) => f(...args));
/** Un dessin par coup : [jusqu'à cet instant (ms), ce qui blesse]. */
export const inTurn = (...all: [number, Discs][]): Discs => (root, s, ms, broken) => (all.find(([until]) => ms < until) ?? all.at(-1)!)[1](root, s, ms, broken);
export const nothing: Discs = () => [];

// ------------------------------------------------------------ les zones qu'on frappe
interface Zone { lines: [points: Point[], r: number][]; factor?: number; bare?: number } // factor : dégâts reçus ; bare : une fois cassée
/** « tête » d'abord (1,5 par défaut), « corps » en dernier. */
export const zones = (all: Record<string, Zone>) => (root: THREE.Object3D, s: number, broken: Broken): Part[] =>
  Object.entries(all).map(([name, { lines, factor = name === 'tête' ? 1.5 : 1, bare = factor }]) => ({ name, factor: broken(name) ? bare : factor, discs: lines.flatMap(([points, r]) => along(root, points, r, s)) }));

// ------------------------------------------------------------ ce qu'on voit
const last = (on: Stage): Disc => on.discs().at(-1)!;
/** Un choc au sol : fissures, cailloux, poussière. */
export const impact = (at: number[], { color = 0xffe2b0, rocks = 24, flame }: { color?: number; rocks?: number; flame?: Flame } = {}): Cue => ({ at, draw: (fx, on) => {
  const d = last(on);
  fx.print('crack', d, 1.4 * d.r, 1.4 * d.r, Math.random() * 6, 3000, 0x1f1a18);
  fx.rocks(d, rocks, { speed: 8 + d.r, r: 0.12 + 0.07 * d.r, spread: d.r * 0.6, color: STONE });
  fx.roll(d, 0.5 * d.r, 1.15 * d.r, 24, { r: 0.35 + 0.12 * d.r, life: 850 });
  fx.ring(d, 1, d.r, 320, color, { wide: 0.15 });
  if (flame) fx.blast(d, 0.8 * d.r, false, flame);
} });
/** Des anneaux qui s'ouvrent jusqu'au bord de ce qui touche. */
export const waves = (at: number[], color: number, n = 3): Cue => ({ at, draw: (fx, on) => {
  const d = last(on);
  for (let i = 0; i < n; i++) fx.ring({ x: d.x, z: d.z, y: 0.12 + 0.02 * i }, 1, d.r * (1 - 0.12 * i), 480, color, { wide: 0.13, delay: 110 * i });
  fx.roll(d, 0.6 * d.r, 1.1 * d.r, 24, { r: 0.6, life: 700 });
} });
/** Un souffle : des traits qui filent tout autour. */
export const wind = (at: number[], color = 0xe4f1ff): Cue => ({ at, draw: (fx, on) => {
  const { x, z, r } = last(on);
  for (let i = 0; i < 80; i++) {
    const [a, speed] = [(i / 80) * 2 * Math.PI, r * 6.5 * (0.45 + 0.55 * Math.random())];
    fx.bit('streak', { x: x + Math.cos(a) * 1.5, y: 0.3 + 2.6 * Math.random(), z: z + Math.sin(a) * 1.5 }, [Math.cos(a) * speed, 0.4, Math.sin(a) * speed], 0.1, 560, color, 220 * Math.random());
  }
} });
/** Une gerbe de cet élément dans chaque zone touchée. */
export const burst = (at: number[], flame: Flame): Cue => ({ at, draw: (fx, on) => { for (const d of on.discs().slice(-4)) fx.blast(d, 0.7 * d.r, true, flame); } });
/** L'empreinte des crocs et des éclats rouges, sous le museau. */
export const fangs = (at: number[], [name, y]: Point, color = BLOOD): Cue => ({ at, draw: (fx, on) => {
  const [snout, way] = [bone(on, name, y), heading(on)];
  fx.print('fangs', flat(snout), 1.7 * on.size, 1.7 * on.size, Math.atan2(way.x, way.z), 1500, color);
  fx.sparks({ x: snout.x, y: 0.5, z: snout.z }, 24, 18, 0.12, color);
  fx.rocks(flat(snout), 6, { speed: 5, r: 0.17 });
} });
/** Une traînée derrière une griffe, une faux, un bec : entre deux points, un peu avant et pendant chaque passage. */
export const slash = (spans: [number, number][], from: Point, to: Point, color: number, lead = 120): Cue => ({ from: spans[0][0] - lead, to: spans.at(-1)![1], every: 1, draw: (fx, on, ms) => {
  if (spans.some(([a, b]) => ms > a - lead && ms < b)) fx.trail(`lame ${from[0]}`, bone(on, ...from), bone(on, ...to), color, 220);
} });
/** Des griffures au sol sous un os, dans le sens où il regarde. */
export const gouges = (at: number[], names: string[]): Cue => ({ at, draw: (fx, on) => { const way = heading(on); for (const n of names) fx.print('gouge', flat(bone(on, n)), 0.7 * on.size, 1.1 * on.size, Math.atan2(way.x, way.z), 2400, 0x2b2522); } });
/** La course : poussière et sillons sous les pattes, puis il freine. */
export const gallop = ({ rush }: BossAttack, feet: string[], color = DUST): Cue[] => [
  { from: rush!.from * 0.35, to: rush!.from, every: 90, draw: (fx, on) => { const back = heading(on).multiplyScalar(-5); fx.bit('dust', flat(bone(on, feet[0] ?? 'hips')), [back.x + Math.random() - 0.5, 1.8, back.z + Math.random() - 0.5], 0.3 * on.size, 520, color); } },
  { from: rush!.from, to: rush!.to + rush!.skid, every: 45, draw: (fx, on, ms) => {
    const [way, push] = [heading(on), ms > rush!.to ? 6 : -2];
    for (const n of feet) {
      const at = flat(bone(on, n));
      fx.print('gouge', at, 0.35 * on.size, 0.7 * on.size, Math.atan2(way.x, way.z), 2400, 0x2b2522);
      for (let i = 0; i < 4 / feet.length; i++) fx.bit('dust', at, [way.x * push + 3 * (Math.random() - 0.5), 1 + 2.4 * Math.random(), way.z * push + 3 * (Math.random() - 0.5)], (0.35 + 0.35 * Math.random()) * on.size, 1100, color);
    }
  } },
];
/** L'éclair au bout de la gueule quand il tire. */
export const muzzle = (at: number[], flame: Flame, sky = false): Cue => ({ at, draw: (fx, on) => {
  const { at: from } = mouth(on);
  const way = sky ? new THREE.Vector3(0, 1, 0) : heading(on);
  fx.ring(from, 0.3, sky ? 2.6 : 1.7, 220, flameHue(flame), { way, wide: 0.28, drift: 1.3 });
  for (let i = 0; i < 12; i++) { const k = (sky ? 12 : 5) + 12 * Math.random(); fx.bit('streak', from, [way.x * k + 5 * (Math.random() - 0.5), way.y * k + 4 * (Math.random() - 0.4), way.z * k + 5 * (Math.random() - 0.5)], 0.11, 360, flameHue(flame)); }
} });
/** Le sol que le jet a touché garde sa trace. */
export const soak = ([from, to]: [number, number], flame: Flame): Cue => ({ from: from + 60, to, every: 55, draw: (fx, on) => {
  const low = on.discs().filter((d) => (d.y ?? 1) < 1.6);
  if (!low.length) return;
  const at = low[Math.floor(Math.random() * low.length)];
  fx.print('scorch', at, at.r, at.r, Math.random() * 6.3, 2600, 0x1d1513);
  for (let i = 0; i < 3; i++) { const end = low[Math.floor(Math.random() * low.length)]; fx.bit('fire', { x: end.x + 2.4 * (Math.random() - 0.5) * end.r, y: 0.15, z: end.z + 2.4 * (Math.random() - 0.5) * end.r }, [0, 2.5 * Math.random(), 0], 0.12 + 0.16 * Math.random(), 500 + 600 * Math.random(), 0xffffff, 0, flame); }
} });
/** Un nuage qui remplit ce qui touche. */
export const cloud = ([from, to]: [number, number], color: number, every = 60): Cue => ({ from, to, every, draw: (fx, on) => {
  for (const d of on.discs().slice(-4)) for (let i = 0; i < 4; i++) { const [a, k] = [Math.random() * 6.3, d.r * Math.sqrt(Math.random())]; fx.bit('dust', { x: d.x + Math.cos(a) * k, y: 0.4 + 1.6 * Math.random(), z: d.z + Math.sin(a) * k }, [Math.cos(a) * 1.5, 0.8, Math.sin(a) * 1.5], 0.35 + 0.12 * d.r * Math.random(), 800, color); }
} });
/** Le cri : des ondes qui sortent de la gueule, et d'autres au sol. */
export const shout = (color = BLOOD): Cue[] => [
  { from: 820, to: 1520, every: 110, draw: (fx, on) => { const { at, way } = mouth(on); fx.ring(at, 0.5, 6, 520, color, { way, wide: 0.1, drift: 7 }); } },
  { at: [820], draw: (fx, on) => { for (const i of [0, 1, 2]) fx.ring(flat(on.root.position), 1, 9 * on.size, 700, color, { wide: 0.07, delay: 170 * i }); } },
];
const spray = (fx: Volumes, on: Stage, n: number): void => { const at = flat(on.root.position); fx.rocks(at, n, { speed: 9, r: 0.24, spread: 1.2 * on.size }); fx.roll(at, 0.8 * on.size, 1.7 * on.size, n, { r: 0.6, life: 700 }); };

// ------------------------------------------------------------ les gestes complets
/** Prépare les gestes d'un monstre : chacun va chercher ses temps dans la fiche. `head` : os de la gueule et longueur du museau. */
export function moves({ sheet }: Monstre, { head = ['head', 1.4] as Point, feet = ['hand_L', 'hand_R'] } = {}) {
  const of = (id: string): BossAttack => {
    const found = sheet.attacks.find((a) => a.id === id);
    if (!found) throw new Error(`attaque absente de la fiche : ${sheet.id}/${id}`);
    return found;
  };
  const beats = (id: string) => of(id).active.map(([from]) => from);
  type More = Partial<Look>;
  const make = (id: string, name: string, tell: string, look: Pick<Look, 'discs'> & More, more: More): Look => ({ name, tell, clips: [id], shakes: beats(id), ...look, ...more,
    cues: [...(look.cues ?? []), ...(more.cues ?? [])], sounds: [...(look.sounds ?? []), ...(more.sounds ?? [])] });
  return {
    of, beats,
    /** Coups de gueule ou de bec, un par passage. */
    bite: (id: string, name: string, tell: string, { r = 0.8, color = BLOOD, ...more }: More & { r?: number; color?: number } = {}) => make(id, name, tell, {
      discs: bones([[head[0], 0], [head[0], head[1] * 1.15]], r),
      sounds: beats(id).flatMap((b): Sound[] => [[b - 400, 'gueule'], [b - 95, 'croc']]),
      cues: [slash(of(id).active, [head[0], head[1] * 0.5], [head[0], head[1] * 1.3], color), fangs(beats(id), head, color)],
    }, more),
    /** Un écrasement : `discs` dit où. */
    slam: (id: string, name: string, tell: string, { color, rocks, ...more }: More & Pick<Look, 'discs'> & { color?: number; rocks?: number }) => make(id, name, tell, {
      discs: more.discs, sounds: beats(id).flatMap((b): Sound[] => [[Math.max(0, b - 700), 'queue_arme'], [b, 'ecrasement']]), cues: [impact(beats(id), { color, rocks, flame: more.flame })],
    }, more),
    /** Une griffe, une faux, une pince qui fauche : les os de la lame, base puis bout. */
    claw: (id: string, name: string, tell: string, { blades, r = 0.7, color, ...more }: More & { blades: [Point, Point][]; r?: number; color: number }) => {
      const spans = of(id).active; // une lame par passage, à tour de rôle
      const blade = (i: number) => blades[i % blades.length];
      return make(id, name, tell, {
        discs: inTurn(...spans.map(([, to], i): [number, Discs] => [i === spans.length - 1 ? Infinity : to + 1, bones(blade(i), r)])),
        sounds: spans.flatMap(([b]): Sound[] => [[Math.max(0, b - 350), 'queue_arme'], [b, 'queue', 1.25]]),
        cues: spans.flatMap((span, i): Cue[] => [slash([span], ...blade(i), color), { from: span[0], to: span[1], every: 40, draw: (fx, on) => { // elle rase le sol
          const at = flat(bone(on, ...blade(i)[1]));
          fx.roll(at, 0.2, 0.7 * on.size, 3, { r: 0.28 * on.size, life: 560 });
          fx.sparks({ ...at, y: 0.4 }, 2, 9, 0.1, color);
        } }]), shakes: [],
      }, more);
    },
    /** La queue (ou tout le corps) balaie : les os de la partie qui blesse, base puis bout. */
    tail: (id: string, name: string, tell: string, { blade, r = 0.7, color, chips = 2, ...more }: More & { blade: [Point, Point]; r?: number; color: number; chips?: number }) => make(id, name, tell, {
      discs: bones(blade, r), sounds: [[0, '~grogne'], [Math.max(0, beats(id)[0] - 700), 'queue_arme'], [beats(id)[0], 'queue']], cues: sweep(() => blade, color, of(id).active[0], chips), shakes: [],
    }, more),
    /** Un souffle tout autour, qui repousse. */
    gust: (id: string, name: string, tell: string, { r = 4.3, color = 0xe4f1ff, ...more }: More & { r?: number; color?: number } = {}) => make(id, name, tell, {
      discs: around(r), sounds: [[0, '~grogne'], [Math.max(0, beats(id)[0] - 750), 'aile'], [beats(id)[0] - 30, 'souffle']], cues: [waves(beats(id), color), wind(beats(id), color)],
    }, more),
    /** Il se laisse tomber, ou piétine : anneaux au sol tout autour. */
    stomp: (id: string, name: string, tell: string, { r = 3, color = 0xffb03a, ...more }: More & { r?: number; color?: number } = {}) => make(id, name, tell, {
      discs: around(r), sounds: [[0, '~grogne'], ...beats(id).map((b): Sound => [b, 'poings'])], cues: [waves(beats(id), color), impact(beats(id), { color })],
    }, more),
    /** Il fonce droit devant : ce qui blesse va de la croupe au museau. */
    charge: (id: string, name: string, tell: string, { r = 1, color = DUST, ...more }: More & { r?: number; color?: number } = {}) => {
      const { from, to } = of(id).rush!;
      const steps = Array.from({ length: Math.max(1, Math.round((to - from) / 400)) }, (_, i) => from + 400 * i);
      return make(id, name, tell, { discs: bones([['hips', 0], ['chest', 0], [head[0], 0], head], r), shakes: steps, sounds: [[0, '~cri'], ...steps.map((t): Sound => [t - 20, 'galop']), [to, 'souffle']], cues: gallop(of(id), feet, color) }, more);
    },
    /** Il bondit ou s'envole, puis s'écrase : `discs` dit où. */
    leap: (id: string, name: string, tell: string, { color, wings = false, ...more }: More & Pick<Look, 'discs'> & { color?: number; wings?: boolean }) => {
      const { from, lock, to } = of(id).flight!;
      const flaps = wings ? Array.from({ length: Math.floor((lock - from) / 480) }, (_, i): Sound => [from + 450 + 480 * i, 'aile']) : [];
      return make(id, name, tell, { discs: more.discs, sounds: [[0, '~cri'], [from, 'envol'], ...flaps, [lock, 'pique'], [to, 'ecrasement']], shakes: [beats(id)[0]],
        cues: [{ at: [from], draw: (fx, on) => fx.roll(flat(on.root.position), 1.2, 3.4 * on.size, 24, { r: 0.6, life: 800 }) }, impact(beats(id), { color, rocks: 34, flame: more.flame })] }, more);
    },
    /** Il s'enfonce, file sous le sol (la terre se soulève au-dessus de lui) et jaillit. */
    dig: (id: string, name: string, tell: string, { r = 1.8, color, ...more }: More & { r?: number; color?: number } = {}) => {
      const { from, lock, to } = of(id).flight!;
      return make(id, name, tell, { discs: around(r), sounds: [[0, '~grogne'], [from * 0.5, 'galop'], [from, 'galop'], [lock, 'queue_arme'], [to, 'poings']], shakes: [from, beats(id)[0]], cues: [
        { from: from * 0.4, to: from, every: 80, draw: (fx, on) => spray(fx, on, 5) },
        { from, to: lock, every: 60, draw: (fx, on) => { const at = flat(on.root.position); fx.rocks(at, 2, { speed: 4, r: 0.3, spread: 0.8 * on.size }); fx.roll(at, 0.3, 1.1 * on.size, 4, { r: 0.45 * on.size, life: 700 }); } },
        { from: lock, to, every: 70, draw: (fx, on) => { const at = flat(on.root.position); fx.ring(at, r * on.size, 0.95 * r * on.size, 140, 0xff8a3a, { wide: 0.1 }); fx.rocks(at, 4, { speed: 5, r: 0.2, spread: r * on.size * 0.8 }); } }, // le sol tremble là où il va sortir
        impact(beats(id), { color, rocks: 44, flame: more.flame }),
      ] }, more);
    },
    /** Il crache droit devant (boules) ou vers le ciel (sky : elles retombent). */
    spit: (id: string, name: string, tell: string, { sky = false, ...more }: More & { flame: Flame; sky?: boolean }) => {
      const shots = of(id).shoots!.volleys.map((v) => v.at);
      return make(id, name, tell, { discs: nothing, sounds: [[0, sky ? '~cri' : '~grogne'], ...shots.map((t): Sound => [t, 'feu_tir'])], heats: shots, shakes: [], cues: [muzzle(shots, more.flame, sky)] }, more);
    },
    /** Un jet continu qui balaie. */
    breath: (id: string, name: string, tell: string, { reach = 13.5, wide = 1, ...more }: More & { flame: Flame; reach?: number; wide?: number }) => {
      const span = of(id).active[0];
      return make(id, name, tell, { discs: jet({ from: span[0], reach, wide, bone: [...head] }), jet: true, heats: [span[0]], sounds: [[100, 'inspire'], [span[0] - 30, 'flammes']], shakes: [], cues: [soak(span, more.flame)] }, more);
    },
    /** Tout ce qui l'entoure, de façon continue : toupie, nuage, champ d'éclairs. */
    aura: (id: string, name: string, tell: string, { r = 3.4, color, ...more }: More & { r?: number; color: number }) => {
      const span: [number, number] = [beats(id)[0], of(id).active.at(-1)![1]];
      return make(id, name, tell, { discs: around(r), sounds: [[0, '~grogne'], [Math.max(0, span[0] - 600), 'inspire'], [span[0], 'souffle']], cues: [cloud(span, color), waves(beats(id), color, 2)] }, more);
    },
    /** Le cri de rage, le même instant pour tous. */
    rage: (tell = 'Blessé, il hurle : ce cri ne blesse pas, frappe ! Ensuite ses pauses raccourcissent et il enchaîne.', color = BLOOD): Look => ({ name: 'Cri de rage', tell, clips: ['rage'], shakes: [820], sounds: [[0, '~grogne'], [760, '~rage']], discs: nothing, cues: shout(color) }),
  };
}

/** Familles de cris (sons/, tools/sons/bruitages.py). */
export type Voice = 'vouivre' | 'behemoth' | 'insecte' | 'oiseau' | 'serpent' | 'fauve' | 'geant' | 'pierre' | 'spectre';
/** Le monstre vu par la page. */
export interface Bete {
  name: string; // avec son article : « le Griffon », « l’Hydre »
  blurb: string; // une phrase pour le menu
  voice: { of: Voice; rate: number }; // sa famille de cris ; rate > 1 : plus aigu
  parts: ReturnType<typeof zones>;
  breaks: Record<string, { layer: string; cry: string; falls: boolean; bone: string; sound?: 'casse_ailes' | 'casse_cornes' | 'casse_queue' }>; // une ligne par partie de la fiche
  sores: Record<string, { name: string; bones: string[] }>; // une ligne par zone
  looks: Record<string, Look>; // une ligne par attaque
}
