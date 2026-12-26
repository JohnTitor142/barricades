import { HYDRE } from '../../../../shared/src/content/monstres/hydre.ts';
import { flameHue } from '../flammes.ts';
import { bone } from '../signatures.ts';
import { type Bete, around, bones, both, burst, fangs, inTurn, moves, slash, zones } from './gestes.ts';

const m = moves(HYDRE, { head: ['head', 1.9], feet: ['hand_L', 'hand_R'] });
type Line = [points: [string, number][], r: number];
const SIDES = ['b', 'c'];
const maw = (s: string) => bones([[`neck3${s}`, 0], [`head${s}`, 0], [`head${s}`, 1.8]], 0.75);
const beats = m.of('triple').active.map(([from]) => from);
const body: Line[] = [
  [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 1.15],
  [[['neck1', 0], ['neck2', 0], ['neck3', 0], ['head', 0]], 0.45],
  ...SIDES.map((s): Line => [[['chest', 0], [`neck1${s}`, 0], [`neck2${s}`, 0]], 0.45]),
  [[['tail1', 0], ['tail3', 0], ['tail4', 0.6]], 0.4],
  ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): Line => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.45]),
];
const head: Line[] = [[[['head', 0], ['head', 1.8]], 0.7]];
const whole = zones({ tête: { lines: head, bare: 1.75 }, cous: { lines: SIDES.map((s): Line => [[[`neck2${s}`, 0], [`neck3${s}`, 0], [`head${s}`, 0], [`head${s}`, 1.6]], 0.55]), factor: 1.25 }, corps: { lines: body } });
const stumps = zones({ tête: { lines: head, bare: 1.75 }, cous: { lines: SIDES.map((s): Line => [[[`neck1${s}`, 0], [`neck2${s}`, 0.4]], 0.5]), bare: 1.4 }, corps: { lines: body } });

export const hydre: Bete = {
  name: 'l’Hydre',
  blurb: 'Trois cous, trois gueules. Elles mordent à tour de rôle, fauchent ensemble, et noient l’arène sous un déluge.',
  voice: { of: 'serpent', rate: 0.75 },
  parts: (root, s, broken) => (broken('cous') ? stumps : whole)(root, s, broken),
  breaks: {
    tête: { layer: 'crete', cry: 'CRÊTE BRISÉE !', falls: true, bone: 'head', sound: 'casse_cornes' },
    cous: { layer: 'cous', cry: 'DEUX TÊTES TRANCHÉES !', falls: true, bone: 'chest', sound: 'casse_queue' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, cous: { name: 'cous', bones: ['neck1b', 'neck1c'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    // une tête par passage : la droite, la gauche, puis celle du milieu
    triple: m.claw('triple', 'Les trois gueules', 'Une tête se cabre et mord, puis une autre, puis celle du milieu. Éloigne-toi de celle qui se dresse, et punis après la troisième.', { color: 0xffd23a,
      blades: ['c', 'b', ''].map((s): [[string, number], [string, number]] => [[`head${s}`, 0.6], [`head${s}`, 1.8]]),
      discs: inTurn([beats[0] + 100, maw('c')], [beats[1] + 100, maw('b')], [Infinity, maw('')]), shakes: beats,
      sounds: beats.flatMap((b): [number, string][] => [[b - 400, 'gueule'], [b - 95, 'croc']]),
      cues: ['c', 'b', ''].map((s, i) => fangs([beats[i]], [`head${s}`, 1.8])) }),
    fauchage: m.tail('fauchage', 'Fauchage des cous', 'Les trois cous partent d’un côté, puis rasent le sol jusqu’à l’autre. Roule à travers, saute, ou recule loin.', { blade: [['neck2', 0], ['head', 1.6]], color: 0x66c8ff, chips: 3,
      discs: (root, s, ms, broken) => both(bones([['neck2', 0], ['neck3', 0], ['head', 0], ['head', 1.6]], 0.8), ...SIDES.map((k) => bones(broken('cous') ? [[`neck1${k}`, 0], [`neck2${k}`, 0]] : [[`neck2${k}`, 0], [`neck3${k}`, 0], [`head${k}`, 0], [`head${k}`, 1.6]], 0.7)))(root, s, ms, broken),
      cues: SIDES.map((k) => slash([m.of('fauchage').active[0]], [`head${k}`, 0], [`head${k}`, 1.8], 0x66c8ff)) }),
    pietine: m.stomp('pietine', 'Lame de fond', 'Elle se cabre de tout l’avant, gueules au ciel, puis s’abat à plat ventre : l’eau jaillit tout autour. Sors du cercle ou roule au choc.', { r: 3.5, color: 0x4fb0ff, discs: around(3.5), cues: [burst([1350], 'eau')] }),
    crachat: m.spit('crachat', 'Triple crachat', 'Les gorges se gonflent et les cous s’ouvrent : trois boules d’eau, puis cinq en éventail. Glisse-toi entre deux.', { flame: 'eau', cues: [{ at: m.of('crachat').shoots!.volleys.map((v) => v.at), draw: (fx, on) => {
      for (const s of SIDES) { const at = bone(on, `jaw${s}`, 1.2); fx.ring(at, 0.3, 1.8, 240, flameHue('eau'), { way: bone(on, `head${s}`, 2).sub(bone(on, `head${s}`)).normalize(), wide: 0.28, drift: 1.4 }); }
    } }] }),
    deluge: m.spit('deluge', 'Déluge', 'Les trois gueules gargouillent vers le ciel : des trombes d’eau tombent là où tu étais. Ne t’arrête pas.', { flame: 'eau', sky: true }),
    rage: m.rage('Blessée, elle hurle de ses trois gueules : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', 0x66c8ff),
  },
};
