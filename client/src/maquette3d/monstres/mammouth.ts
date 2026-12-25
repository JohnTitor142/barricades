import { MAMMOUTH } from '../../../../shared/src/content/monstres/mammouth.ts';
import { jet } from '../foes.ts';
import { type Bete, bones, both, burst, front, gouges, impact, moves, waves, wind, zones } from './gestes.ts';

const m = moves(MAMMOUTH, { head: ['head', 1.3], feet: ['hand_L', 'hand_R', 'foot_L', 'foot_R'] });
const TRUNK: [string, number][] = [['trunk_1', 0], ['trunk_2', 0], ['trunk_3', 0], ['trunk_4', 0], ['trunk_5', 0], ['trunk_5', 0.5]];
const tusk = (s: string): [string, number][] => [[`tusk${s}_1`, 0], [`tusk${s}_2`, 0], [`tusk${s}_2`, 1.6]];
const TUSKS = both(bones(tusk('L'), 0.8), bones(tusk('R'), 0.8));
const ICE = 0x8fe0ff, SNOW = 0xf2f8ff;

export const mammouth: Bete = {
  name: 'le Mammouth',
  blurb: 'Une montagne de toison aux défenses de glace. Lent, mais tout ce qu’il touche s’envole, et sa trompe souffle le blizzard.',
  voice: { of: 'behemoth', rate: 0.8 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.2]], 1], [tusk('L'), 0.45], [tusk('R'), 0.45]], bare: 1.75 },
    trompe: { lines: [[TRUNK, 0.55]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 1.6],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.3]], 0.65]),
    ] },
  }),
  breaks: {
    tête: { layer: 'defenses', cry: 'DÉFENSES BRISÉES !', falls: true, bone: 'head', sound: 'casse_cornes' },
    trompe: { layer: 'trompe', cry: 'TROMPE TRANCHÉE !', falls: true, bone: 'head', sound: 'casse_queue' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, trompe: { name: 'trompe', bones: ['trunk_2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    defenses: m.slam('defenses', 'Labour des défenses', 'Il couche la tête d’un côté, défenses au sol, puis les relève d’un coup devant lui. Sors sur le côté.', {
      discs: both(TUSKS, front(4.6, 2)), color: ICE, flame: 'glace', sounds: [[350, 'galop'], [1250, 'queue', 0.8]],
      cues: [{ from: 700, to: 1350, every: 50, draw: (fx, on) => { const d = on.discs().at(-1)!; fx.rocks({ x: d.x + (Math.random() - 0.5) * d.r, z: d.z }, 2, { speed: 7, r: 0.3 }); fx.roll(d, 0.3, 2, 3, { r: 0.7, life: 700 }); } }],
    }),
    trompe: m.slam('trompe', 'Fauchage de trompe', 'La trompe se dresse sur un côté, puis balaie tout l’avant au ras du sol. Roule à travers, ou recule loin.', {
      discs: both(bones(TRUNK, 1.1), front(4, 1.7)), color: 0xc9d6ee, sounds: [[500, 'inspire'], [1230, 'queue', 0.9]], shakes: [],
      cues: [{ from: 1200, to: 1480, every: 1, draw: (fx, on) => fx.trail('queue', on.root.getObjectByName('trunk_3')!.getWorldPosition(on.root.position.clone()), on.root.getObjectByName('trunk_5')!.getWorldPosition(on.root.position.clone()), 0xdfe9ff, 300) }, waves([1330], 0xc9d6ee, 2)],
    }),
    cabre: m.slam('cabre', 'Chute du colosse', 'Il se cabre de toute sa hauteur et retombe : la glace jaillit devant lui. Éloigne-toi quand ses pattes quittent le sol.', {
      discs: front(3.8, 2.7), color: ICE, flame: 'glace', rocks: 36, shakes: [1900], sounds: [[500, '~cri']],
      cues: [burst([1900, 1960], 'glace'), waves([1900], SNOW), gouges([1900], ['hand_L', 'hand_R'])],
    }),
    pietine: m.stomp('pietine', 'Piétinement', 'Il se soulève et retombe deux fois : le sol tremble tout autour de lui. Une roulade par coup, ou reste loin.', { r: 3.7, color: SNOW }),
    blizzard: m.breath('blizzard', 'Souffle de blizzard', 'La trompe se lève et aspire, puis souffle un jet de givre qui balaie. Colle-toi à lui ou traverse en roulant.', {
      flame: 'glace', discs: jet({ from: 1700, reach: 10, wide: 1.3, bone: ['trunk_3', 0.5] }), sounds: [[400, '~cri']],
      cues: [wind([1700], ICE), { from: 500, to: 1600, every: 60, draw: (fx, on) => { const at = on.root.getObjectByName('trunk_5')!.getWorldPosition(on.root.position.clone()); fx.bit('streak', { x: at.x + 4 * (Math.random() - 0.5), y: at.y + 3 * (Math.random() - 0.5), z: at.z + 4 * (Math.random() - 0.5) }, [0, 0.6, 0], 0.16, 320, ICE); } }],
    }),
    charge: m.charge('charge', 'Charge', 'Il gratte le sol, puis fonce comme un éboulement. Cours de côté dès qu’il baisse la tête.', { r: 1.4, color: SNOW, discs: bones([['hips', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 1.4), cues: [impact([1300], { color: ICE })] }),
    rage: m.rage('Blessé, il barrit, trompe au ciel : ce cri ne blesse pas, frappe ! Ensuite ses coups se suivent de près.', ICE),
  },
};
