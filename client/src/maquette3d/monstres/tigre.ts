import { TIGRE } from '../../../../shared/src/content/monstres/tigre.ts';
import { type Bete, around, bones, both, burst, front, impact, moves, waves, zones } from './gestes.ts';
import { type Cue, bone, flat } from '../signatures.ts';

const m = moves(TIGRE, { head: ['head', 1.3], feet: ['hand_L', 'foot_R'] });
const BOLT = 0xfff27a, AZURE = 0x8fd8ff;
/** Des étincelles le long de la crinière pendant qu'elle se charge. */
const crackle = (from: number, to: number): Cue => ({ from, to, every: 45, draw: (fx, on) => {
  const at = bone(on, ['maneA_1', 'maneB_1', 'maneC_1'][Math.floor(Math.random() * 3)], 0.7 * Math.random());
  fx.sparks(at, 3, 7, 0.11, Math.random() < 0.5 ? BOLT : AZURE);
} });

export const tigre: Bete = {
  name: 'le Tigre-foudre',
  blurb: 'Deux sabres démesurés et une crinière qui crépite. Il se coule sur le côté, bondit, et la foudre suit.',
  voice: { of: 'fauve', rate: 1.1 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.2]], 0.65], [[['jaw', 0.4], ['jaw', 1]], 0.4]], bare: 1.75 },
    queue: { lines: [[[['tail2', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 1.4]], 0.45]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 0.85],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.35]),
    ] },
  }),
  breaks: {
    tête: { layer: 'sabres', cry: 'SABRES BRISÉS !', falls: true, bone: 'head', sound: 'casse_cornes' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail3' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, queue: { name: 'queue', bones: ['tail2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    griffes: m.claw('griffes', 'Double coup de griffes', 'Il lève une patte, puis l’autre : deux fauchages rapides. Roule à travers le premier, puis encore.', {
      blades: [[['hand_R2', 0.4], ['hand_R', 0.9]], [['hand_L2', 0.4], ['hand_L', 0.9]]], color: BOLT,
      discs: (root, s, ms) => both(bones(ms < 1100 ? [['hand_R2', 0], ['hand_R', 0.9]] : [['hand_L2', 0], ['hand_L', 0.9]], 0.9), front(3.6, 1.7))(root, s, ms, () => false),
    }),
    flanc: m.bite('flanc', 'Pas de côté', 'Il se coule sur un côté, tout plié : il revient mordre en travers. Roule quand les sabres se lèvent.', {
      r: 1.1, color: AZURE, discs: bones([['chest', 0], ['head', 0], ['head', 1.6]], 1.1),
      sounds: [[0, '~grogne'], [300, 'queue', 1.3], [1100, 'gueule'], [1330, 'croc']],
      cues: [{ from: 250, to: 800, every: 40, draw: (fx, on) => fx.roll(flat(bone(on, 'chest')), 0.3, 1.4, 4, { r: 0.45, life: 600 }) }],
    }),
    bond: m.leap('bond', 'Bond foudroyant', 'Il se tapit et saute sur toi. L’ombre se fige : roule de côté avant qu’il retombe.', {
      color: BOLT, discs: both(bones([['hips', 0], ['chest', 0], ['head', 1]], 1.2), front(3, 2)), cues: [burst([1900], 'foudre')],
    }),
    decharge: m.stomp('decharge', 'Crinière d’orage', 'Il se ramasse, crinière hérissée et crépitante. Quand il se cambre, la foudre éclate tout autour : roule, ou sors du cercle.', {
      r: 4.4, color: BOLT, discs: around(4.4), sounds: [[500, 'inspire'], [1480, 'souffle']], shakes: [1500],
      cues: [crackle(300, 1900), burst([1500], 'foudre'), waves([1500], AZURE), impact([1500], { color: BOLT, flame: 'foudre' }),
        { at: [1500], draw: (fx, on) => { const d = on.discs().at(-1)!; for (let i = 0; i < 10; i++) { const [a, k] = [(i / 10) * 6.3, d.r * (0.35 + 0.6 * Math.random())]; fx.blast({ x: d.x + Math.cos(a) * k, z: d.z + Math.sin(a) * k }, 0.9, false, 'foudre'); } } }],
    }),
    fouet: m.tail('fouet', 'Fouet de queue', 'Dans son dos, sa queue s’enroule d’un côté puis fauche. Roule à travers, ou reviens devant lui.', { blade: [['tail2', 0], ['tail5', 1.3]], r: 0.9, color: BOLT }),
    rage: m.rage('Blessé, il hurle, crinière dressée : ce cri ne blesse pas, frappe ! Ensuite il enchaîne sans souffler.', BOLT),
  },
};
