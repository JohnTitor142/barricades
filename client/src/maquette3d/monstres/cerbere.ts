import { CERBERE } from '../../../../shared/src/content/monstres/cerbere.ts';
import { jet } from '../foes.ts';
import { bone, flat } from '../signatures.ts';
import { type Bete, around, bones, both, burst, fangs, front, inTurn, moves, muzzle, zones } from './gestes.ts';

const m = moves(CERBERE, { head: ['head', 1.4], feet: ['hand_L', 'hand_R', 'foot_L', 'foot_R'] });
const HEADS = ['head', 'headb', 'headc'];
const jawsOf = (h: string) => bones([[h, 0], [h, 1.7]], 0.95);
const EMBER = 0xff7a1f, VENOM = 0x8fe05a;

export const cerbere: Bete = {
  name: 'le Cerbère',
  blurb: 'Trois gueules, des chaînes brisées et un serpent pour queue. Il mord trois fois, crache le feu, et revient à la charge.',
  voice: { of: 'fauve', rate: 0.8 },
  parts: zones({
    tête: { lines: HEADS.map((h): [[string, number][], number] => [[[h, 0], [h, 1.2]], 0.6]), bare: 1.75 },
    queue: { lines: [[[['tail2', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 1.6]], 0.45]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0]], 1.1],
      ...['', 'b', 'c'].map((s): [[string, number][], number] => [[['chest', 0], [`neck1${s}`, 0], [`neck2${s}`, 0], [`head${s}`, 0]], 0.55]),
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.45]),
    ] },
  }),
  breaks: {
    tête: { layer: 'colliers', cry: 'COLLIERS BRISÉS !', falls: true, bone: 'chest', sound: 'casse_cornes' },
    queue: { layer: 'queue', cry: 'SERPENT TRANCHÉ !', falls: true, bone: 'tail3' },
  },
  sores: { tête: { name: 'têtes', bones: ['head', 'headb', 'headc'] }, queue: { name: 'queue', bones: ['tail2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    morsures: m.bite('morsures', 'Trois gueules', 'Sa droite, sa gauche, puis le milieu : trois morsures. La tête qui recule est la prochaine, roule à chacune.', {
      color: EMBER, discs: inTurn([1100, jawsOf('headc')], [1750, jawsOf('headb')], [Infinity, both(jawsOf('head'), front(3.6, 1.3))]),
      cues: [fangs([900], ['headc', 1.4], EMBER), fangs([1550], ['headb', 1.4], EMBER)],
    }),
    boules: m.spit('boules', 'Boules de braise', 'Une tête crache, puis l’autre, puis les trois ensemble en éventail. Décale-toi à chaque fois.', {
      flame: 'feu', cues: [{ at: [1500, 2100], draw: (fx, on) => { for (const h of HEADS.slice(1)) fx.blast(bone(on, h, 1.4), 0.45, false, 'feu'); } }, muzzle([2100], 'feu')],
    }),
    souffle: m.breath('souffle', 'Triple brasier', 'Les trois gueules inspirent au ciel, puis soufflent en balayant. Passe dans son dos, ou roule à travers le bord du jet.', {
      flame: 'feu', discs: both(jet({ from: 1400, reach: 8.5, wide: 1, bone: ['head', 1.4] }), jet({ from: 1400, reach: 6.5, wide: 0.75, bone: ['headb', 1.4] }), jet({ from: 1400, reach: 6.5, wide: 0.75, bone: ['headc', 1.4] })),
    }),
    brasier: m.stomp('brasier', 'Hurlement de braise', 'Il se dresse et les trois têtes hurlent au ciel. Quand ses pattes retombent, la braise jaillit tout autour : roule.', {
      r: 4.2, color: EMBER, discs: around(4.2), flame: 'feu', sounds: [[300, '~cri']],
      cues: [burst([1350], 'feu'), { at: [1350], draw: (fx, on) => { const d = on.discs().at(-1)!; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3; fx.blast({ x: d.x + Math.cos(a) * 0.75 * d.r, z: d.z + Math.sin(a) * 0.75 * d.r }, 1.2, false, 'feu'); } } }],
    }),
    queue: m.tail('queue', 'Le serpent', 'Dans son dos, le serpent se love d’un côté puis fauche en mordant. Roule à travers, ou repasse devant.', {
      blade: [['tail2', 0], ['tail5', 1.7]], r: 0.9, color: VENOM, cues: [fangs([1200], ['tail5', 1.4], VENOM)],
    }),
    ruee: m.charge('ruee', 'Ruée et volte-face', 'Il fonce, dérape en chassant l’arrière, et peut repartir aussitôt. Roule de côté, et reste sur tes gardes.', {
      r: 1.5, color: EMBER, discs: bones([['hips', 0], ['chest', 0], ['neck1', 0], ['head', 0], ['head', 1]], 1.5),
      cues: [{ from: 900, to: 2300, every: 40, draw: (fx, on) => { for (const n of ['hand_L', 'hand_R']) fx.bit('fire', { ...flat(bone(on, n)), y: 0.2 }, [0, 1.6 * Math.random(), 0], 0.25, 500, 0xffffff, 0, 'feu'); } }],
    }),
    rage: m.rage('Blessé, ses trois têtes hurlent : ce cri ne blesse pas, frappe ! Ensuite il enchaîne les coups.', EMBER),
  },
};
