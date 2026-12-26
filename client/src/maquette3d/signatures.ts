// La signature visuelle de chaque attaque : un seul coup d'œil dit laquelle vient de partir. Une couleur et une forme par attaque,
// jamais partagées par deux attaques du même monstre. Les instants viennent des fiches (shared/src/content/bosses.ts).
//   Vouivre : queue = arc ivoire · morsure = crocs rouges · battement = vent blanc-bleu · piqué = cratère · ruée = sillons et poussière
//             coup de croc = une griffure orangée · retour de queue = arc bleu acier · bond = éventail de griffes au sol
//             recul = poussière poussée devant elle · volte = grand arc doré debout
//             braises = éclair de gueule · souffle = sol brûlé · pluie = gerbe vers le ciel · rage = ondes sonores rouges
//   Béhémoth : poings = deux cratères · queue = arc brun et cailloux · piétinement = anneaux au sol · charge = mur de poussière
import * as THREE from 'three';
import { BEHEMOTH, BITES, STOMPS, VOUIVRE } from '../../../shared/src/content/bosses.ts';
import { type Attack, type Disc, FURY_MS } from './foes.ts';
import type { Spot, Volumes } from './volumes.ts';

/** Ce qu'une signature sait du monstre à cet instant. */
export interface Stage {
  root: THREE.Object3D; // son modèle, à jour
  size: number;
  discs: () => Disc[]; // ce qui blesse
  broken: (part: string) => boolean;
}
export type Draw = (fx: Volumes, on: Stage, ms: number) => void;
/** Un effet à des instants précis, ou répété tous les `every` ms. */
export type Cue = { at: number[]; draw: Draw } | { from: number; to: number; every: number; draw: Draw };

const DUST = 0xb09a7c;
const STONE = 0x7d7160;
const BONE = 0xfff0cc;
const WIND = 0xe4f1ff;
const STEEL = 0x9fc4e8;
const GOLD = 0xffc94a;
const AMBER = 0xff9a4d;
const BLOOD = 0xff3b2a;
const FLAME = 0xff8a1f;

export const bone = ({ root }: Stage, name: string, y = 0): THREE.Vector3 => root.getObjectByName(name)!.localToWorld(new THREE.Vector3(0, y, 0));
export const heading = ({ root }: Stage): THREE.Vector3 => new THREE.Vector3(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y));
export const flat = (p: THREE.Vector3): Spot => ({ x: p.x, z: p.z });
/** La gueule, et le sens où elle crache. */
export const mouth = (on: Stage): { at: THREE.Vector3; way: THREE.Vector3 } => {
  const at = bone(on, 'jaw', 1.3);
  return { at, way: bone(on, 'head', 2.1).sub(bone(on, 'head')).normalize() };
};
const times = (sheet: typeof VOUIVRE, id: string) => sheet.attacks.find((a) => a.id === id)!;
const volleys = (id: string) => times(VOUIVRE, id).shoots!.volleys.map((v) => v.at);
const rushOf = (sheet: typeof VOUIVRE) => times(sheet, 'charge').rush!;

export type Point = [bone: string, y: number];
/** Il fauche : un ruban à plat suit la queue, un autre, debout, suit son bout (vu de profil, le premier disparaît) ; le sol est rayé dessous. */
export const sweep = (blade: (on: Stage) => [Point, Point], color: number, span: [number, number], chips: number): Cue[] => [
  { from: span[0], to: span[1], every: 1, draw: (fx, on) => {
    const [base, end] = blade(on).map((p) => bone(on, ...p));
    fx.trail('queue', base, end, color, 260);
    fx.trail('fil', end.clone().setY(end.y + 0.9 * on.size), end.clone().setY(Math.max(0.1, end.y - 0.3 * on.size)), color, 230);
  } },
  { from: span[0] + 40, to: span[1], every: 40, draw: (fx, on) => {
    const end = bone(on, ...blade(on)[1]);
    const arm = end.clone().sub(on.root.position);
    fx.print('gouge', flat(end), 0.55 * on.size, 0.8 * on.size, Math.atan2(arm.x, arm.z) + Math.PI / 2, 1700, 0x2b2522); // en travers du bras : dans le sens du coup
    fx.roll(flat(end), 0.2, 0.9 * on.size, 2, { r: 0.36 * on.size, life: 620 });
    if (chips) fx.rocks(flat(end), chips, { speed: 6, r: 0.13 * on.size });
  } },
];

const SIGNATURES: Record<string, Record<string, Cue[]>> = {
  vouivre: {
    cleave: sweep((on) => (on.broken('queue') ? [['tail3', 0.8], ['tail4', 0.6]] : [['tail4', 0], ['tail5', 3]]), BONE, times(VOUIVRE, 'cleave').active[0], 0),
    lash: sweep((on) => (on.broken('queue') ? [['tail3', 0.8], ['tail4', 0.6]] : [['tail4', 0], ['tail5', 3]]), STEEL, times(VOUIVRE, 'lash').active[0], 0),
    snap: [
      { from: 550, to: 710, every: 1, draw: (fx, on) => fx.trail('croc', bone(on, 'head', 1.4), bone(on, 'head', 2.7), AMBER, 160) },
      { at: [650], draw: (fx, on) => fx.sparks({ ...flat(bone(on, 'head', 2)), y: 0.6 }, 14, 15, 0.1, AMBER) },
    ],
    pounce: [
      { from: 300, to: 700, every: 70, draw: (fx, on) => { for (const n of ['L', 'R']) fx.bit('dust', flat(bone(on, `toe_${n}`)), [Math.random() - 0.5, 1, Math.random() - 0.5], 0.35, 420, DUST); } },
      { at: [1000], draw: (fx, on) => { // trois sillons par patte, et le sol qui saute
        const way = heading(on);
        for (const n of ['L', 'R']) {
          const at = flat(bone(on, `hand_${n}`));
          for (const k of [-1, 0, 1]) fx.print('gouge', { x: at.x + 0.6 * k * way.z, z: at.z - 0.6 * k * way.x }, 0.35 * on.size, 1.5 * on.size, Math.atan2(way.x, way.z) + 0.25 * k, 2200, 0x2b2522);
          fx.rocks(at, 9, { speed: 8, r: 0.2 });
          fx.roll(at, 0.4, 1.8 * on.size, 10, { r: 0.45, life: 700 });
        }
      } },
    ],
    hop: [{ at: [230, 560], draw: (fx, on) => {
      const way = heading(on).multiplyScalar(5);
      for (const n of ['L', 'R']) for (let i = 0; i < 7; i++) fx.bit('dust', flat(bone(on, `toe_${n}`)), [way.x + 4 * (Math.random() - 0.5), 1 + Math.random(), way.z + 4 * (Math.random() - 0.5)], 0.5 + 0.4 * Math.random(), 750, DUST);
    } }],
    flip: [
      { from: 890, to: 1180, every: 1, draw: (fx, on) => { // un ruban debout : il suit la queue, et un second, étalé en travers, se voit de face
        const tip = bone(on, 'tail5', 3);
        const way = heading(on);
        const side = new THREE.Vector3(way.z, 0, -way.x).multiplyScalar(0.7 * on.size);
        fx.trail('volte', bone(on, 'tail4'), tip, GOLD, 300);
        fx.trail('fil', tip.clone().sub(side), tip.clone().add(side), GOLD, 260);
      } },
      { at: [955], draw: (fx, on) => { const at = on.discs().at(-1); if (at) { fx.rocks(at, 18, { speed: 12, r: 0.25 }); fx.roll(at, 0.4, 2.4, 14, { r: 0.5, life: 700 }); } } },
      { at: [1790], draw: (fx, on) => fx.roll(flat(on.root.position), 1.5, 4 * on.size, 22, { r: 0.55, life: 750 }) },
    ],
    bite: [
      { from: BITES[0] - 130, to: BITES[2] + 30, every: 1, draw: (fx, on, ms) => { // un coup de croc : deux griffures rouges dans l'air
        if (!BITES.some((b) => ms > b - 130 && ms < b + 30)) return;
        fx.trail('croc', bone(on, 'head', 1.2), bone(on, 'head', 2.7), BLOOD, 200);
      } },
      { at: BITES, draw: (fx, on) => {
        const snout = bone(on, 'head', 1.9);
        const way = heading(on);
        fx.print('fangs', flat(snout), 2 * on.size, 2 * on.size, Math.atan2(way.x, way.z), 1500, BLOOD);
        fx.sparks({ x: snout.x, y: 0.5, z: snout.z }, 22, 20, 0.13, BLOOD);
        fx.sparks({ x: snout.x, y: 0.5, z: snout.z }, 10, 14, 0.1, BONE);
        fx.rocks(flat(snout), 6, { speed: 5, r: 0.17 });
      } },
    ],
    gust: [
      { at: [950], draw: (fx, on) => { // les anneaux s'arrêtent au bord de ce qui touche ; les traits de vent filent au-delà, comme le chasseur repoussé
        const { x, z, r } = on.discs().at(-1)!;
        for (const [i, k] of [1, 1, 0.8].entries()) fx.ring({ x, z, y: 0.12 + 0.02 * i }, 1, r * k, 480, WIND, { wide: 0.14, delay: 110 * i });
        for (let i = 0; i < 90; i++) {
          const a = (i / 90) * 2 * Math.PI;
          const speed = r * 6.5 * (0.45 + 0.55 * Math.random());
          fx.bit('streak', { x: x + Math.cos(a) * 1.5, y: 0.3 + 2.6 * Math.random(), z: z + Math.sin(a) * 1.5 }, [Math.cos(a) * speed, 0.4, Math.sin(a) * speed], 0.1, 560, WIND, 220 * Math.random());
        }
        fx.roll({ x, z }, 0.6 * r, 1.15 * r, 34, { r: 0.5, life: 700, color: 0xd8d2c8 });
      } },
    ],
    dive: [
      { at: [500], draw: (fx, on) => fx.roll(flat(on.root.position), 1.5, 4.5 * on.size, 26, { r: 0.6, life: 800 }) }, // le sol soufflé au décollage
      { at: [2400], draw: (fx, on) => {
        const at = on.discs().at(-1)!;
        fx.print('crack', at, 1.9 * at.r, 1.9 * at.r, 0, 3200, 0x1f1a18);
        fx.rocks(at, 40, { speed: 15, r: 0.42, spread: at.r * 0.7, color: STONE });
        fx.roll(at, 0.5 * at.r, 1.5 * at.r, 26, { r: 0.75, life: 900 });
        fx.ring(at, 1, at.r, 260, 0xffe2b0, { wide: 0.16 });
      } },
    ],
    charge: [
      { from: 260, to: rushOf(VOUIVRE).from, every: 90, draw: (fx, on) => { // elle gratte le sol : la poussière part derrière
        const back = heading(on).multiplyScalar(-5);
        for (const n of ['L', 'R']) fx.bit('dust', flat(bone(on, `toe_${n}`)), [back.x + Math.random() - 0.5, 1.6, back.z + Math.random() - 0.5], 0.42, 520, DUST);
      } },
      { from: rushOf(VOUIVRE).from, to: rushOf(VOUIVRE).to + rushOf(VOUIVRE).skid, every: 45, draw: (fx, on, ms) => {
        const way = heading(on);
        const skids = ms > rushOf(VOUIVRE).to;
        for (const n of ['L', 'R']) {
          const at = flat(bone(on, `hand_${n}`));
          fx.print('gouge', at, 0.55, 1.1, Math.atan2(way.x, way.z), 2400, 0x2b2522);
          const push = skids ? 6 : -2; // en freinant, elle pousse la poussière devant elle
          for (let i = 0; i < 3; i++) fx.bit('dust', at, [way.x * push + 3 * (Math.random() - 0.5), 1 + 2.4 * Math.random(), way.z * push + 3 * (Math.random() - 0.5)], 0.8 + 0.6 * Math.random(), 1200, DUST);
        }
        if (skids) fx.rocks(flat(bone(on, 'chest')), 2, { speed: 6, r: 0.2 });
      } },
    ],
    embers: [{ at: volleys('embers'), draw: (fx, on) => { // un éclair au bout de la gueule, dans le sens du tir
      const { at } = mouth(on);
      const way = heading(on);
      fx.ring(at, 0.3, 1.6, 200, FLAME, { way, wide: 0.3, drift: 1.2 });
      for (let i = 0; i < 12; i++) { const k = 5 + 12 * Math.random(); fx.bit('streak', at, [way.x * k + 5 * (Math.random() - 0.5), 4 * (Math.random() - 0.4), way.z * k + 5 * (Math.random() - 0.5)], 0.11, 320, 0xffc23d); }
    } }],
    breath: [{ from: 1100, to: 2050, every: 45, draw: (fx, on) => { // là où le jet touche le sol, la pierre noircit et fume
      const low = on.discs().filter((d) => (d.y ?? 1) < 1.6);
      if (!low.length) return;
      const at = low[Math.floor(Math.random() * low.length)];
      fx.print('scorch', at, at.r, at.r, Math.random() * 6.3, 2600, 0x1d1513);
      for (let i = 0; i < 3; i++) { // de petites flammèches sur la pierre : elles ne brûlent personne, elles restent basses
        const end = low[Math.floor(Math.random() * low.length)];
        fx.bit('fire', { x: end.x + 2.4 * (Math.random() - 0.5) * end.r, y: 0.15, z: end.z + 2.4 * (Math.random() - 0.5) * end.r }, [0, 2.5 * Math.random(), 0], 0.12 + 0.16 * Math.random(), 500 + 600 * Math.random());
      }
    } }],
    rain: [{ at: volleys('rain'), draw: (fx, on) => { // une gerbe vers le ciel
      const { at } = mouth(on);
      fx.ring(at, 0.4, 2.6, 260, FLAME, { wide: 0.24, drift: 1.6 });
      for (let i = 0; i < 14; i++) fx.bit('streak', at, [7 * (Math.random() - 0.5), 12 + 16 * Math.random(), 7 * (Math.random() - 0.5)], 0.12, 420, 0xffc23d);
    } }],
    fury: [
      { from: FURY_MS, to: FURY_MS + 700, every: 110, draw: (fx, on) => { // le cri lui-même : des ondes qui sortent de la gueule
        const { at, way } = mouth(on);
        fx.ring(at, 0.5, 6, 520, BLOOD, { way, wide: 0.1, drift: 7 });
      } },
      { at: [FURY_MS], draw: (fx, on) => {
        const at = flat(on.root.position);
        for (const i of [0, 1, 2]) fx.ring(at, 1, 9 * on.size, 700, BLOOD, { wide: 0.07, delay: 170 * i });
        for (let i = 0; i < 40; i++) { const a = Math.random() * 6.3; const k = 5 * Math.random(); fx.bit('fire', { x: at.x + Math.cos(a) * k, y: 0.3, z: at.z + Math.sin(a) * k }, [Math.cos(a) * 3, 5 + 9 * Math.random(), Math.sin(a) * 3], 0.16, 900, 0xff7a6a); }
      } },
    ],
  },
  behemoth: {
    slam: [{ at: [1350], draw: (fx, on) => {
      for (const n of ['L', 'R']) {
        const fist = flat(bone(on, `hand_${n}`));
        fx.print('crack', fist, 1.5 * on.size, 1.5 * on.size, n === 'L' ? 0 : 2, 3200, 0x1f1a18);
        fx.rocks(fist, 24, { speed: 15, r: 0.6, spread: 3, color: STONE });
      }
      const { x, z, r } = on.discs()[0];
      fx.ring({ x, z }, 2, r, 380, 0xffe2b0, { wide: 0.14 });
      fx.roll({ x, z }, 0.6 * r, r, 34, { r: 1.3, life: 950 });
    } }],
    tail: sweep(() => [['tail2', 0], ['tail3', 1.7]], 0xd9b98a, times(BEHEMOTH, 'tail').active[0], 3),
    stomp: STOMPS.map((at, i): Cue => ({ at: [at], draw: (fx, on) => { // un poing, l'autre, puis tout le corps : de plus en plus large
      const { x, z, r } = on.discs().at(-1)!;
      const last = i === STOMPS.length - 1;
      for (let k = 0; k < (last ? 3 : 1); k++) fx.ring({ x, z }, 1, r, 460, last ? 0xffb03a : 0xffe2b0, { wide: last ? 0.1 : 0.16, delay: 110 * k });
      fx.roll({ x, z }, 0.65 * r, r, last ? 44 : 18, { r: last ? 1.2 : 0.9, life: 800 });
      if (!last) fx.print('crack', { x, z }, r, r, i, 2200, 0x1f1a18);
    } })),
    charge: [
      { from: 300, to: rushOf(BEHEMOTH).from, every: 110, draw: (fx, on) => {
        const back = heading(on).multiplyScalar(-9);
        const foot = flat(bone(on, 'hand_R'));
        for (let i = 0; i < 3; i++) fx.bit('dust', foot, [back.x + 4 * (Math.random() - 0.5), 3, back.z + 4 * (Math.random() - 0.5)], 1, 650, DUST);
      } },
      { from: rushOf(BEHEMOTH).from, to: rushOf(BEHEMOTH).to + rushOf(BEHEMOTH).skid, every: 50, draw: (fx, on, ms) => {
        const way = heading(on);
        const push = ms > rushOf(BEHEMOTH).to ? 9 : -3;
        for (const n of ['L', 'R']) {
          const at = flat(bone(on, `foot_${n}`));
          fx.print('gouge', at, 1.4, 1.7, Math.atan2(way.x, way.z), 2400, 0x2b2522);
          for (let i = 0; i < 2; i++) fx.bit('dust', at, [way.x * push + 6 * (Math.random() - 0.5), 2 + 5 * Math.random(), way.z * push + 6 * (Math.random() - 0.5)], 1.6 + 1.1 * Math.random(), 1300, DUST);
        }
        fx.rocks(flat(bone(on, 'chest')), 1, { speed: 9, r: 0.45 });
      } },
    ],
  },
};
for (const sheet of [VOUIVRE, BEHEMOTH]) for (const { id } of sheet.attacks) if (!SIGNATURES[sheet.id][id]) throw new Error(`attaque sans signature : ${sheet.id}/${id}`);

/** Joue ce que l'attaque montre entre deux instants (ms). */
export function sign(fx: Volumes, foe: string, attack: Attack, from: number, time: number, stage: () => Stage): void {
  const due = (attack.cues ?? SIGNATURES[foe][attack.id]).filter((cue) => ('at' in cue ? cue.at.some((t) => from < t && time >= t)
    : time >= cue.from && time < cue.to && Math.floor((time - cue.from) / cue.every) !== Math.floor((from - cue.from) / cue.every)));
  if (!due.length) return;
  const on = stage();
  for (const cue of due) cue.draw(fx, on, time);
}

/** Longueur des armes, de la poignée à la pointe (m) : les mêmes que dans tools/allonge.mjs, qui vérifie qu'elles vont aussi loin que les règles. */
const BLADES: Record<string, number> = { sword: 2.5, blade_R: 1.55, blade_L: 1.55, lance: 3.35 };
/** Trace d'une arme pendant sa frappe : elle suit la vraie lame, donc aussi un coup de haut en bas. */
export function swing(fx: Volumes, root: THREE.Object3D, color: number): void {
  root.updateMatrixWorld(true);
  const side = new THREE.Vector3(Math.cos(root.rotation.y), 0, -Math.sin(root.rotation.y)).multiplyScalar(0.14);
  for (const [name, long] of Object.entries(BLADES)) {
    const held = root.getObjectByName(name);
    if (!held) continue;
    const tip = held.localToWorld(new THREE.Vector3(0, long, 0));
    fx.trail(name, held.localToWorld(new THREE.Vector3(0, 0.35 * long, 0)), tip, color, 170);
    fx.trail(`${name}_pointe`, tip.clone().sub(side), tip.clone().add(side), color, 170); // vu de dos, un coup vertical ne serait qu'un trait
  }
}
