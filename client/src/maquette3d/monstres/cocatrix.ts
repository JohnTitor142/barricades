import { COCATRIX } from '../../../../shared/src/content/monstres/cocatrix.ts';
import { type Bete, bones, both, burst, cloud, front, gouges, moves, zones } from './gestes.ts';
import { bone } from '../signatures.ts';

const m = moves(COCATRIX, { head: ['head', 1.9], feet: ['foot_L', 'foot_R'] });
const flurry = m.of('picorage').active.map(([from]) => from);
export const cocatrix: Bete = {
  name: 'le Cocatrix',
  blurb: 'Coq géant à queue de serpent. Il picore à toute vitesse, saute éperons en avant et crache un souffle empoisonné.',
  voice: { of: 'oiseau', rate: 0.9 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.8]], 0.65]], bare: 1.75 },
    queue: { lines: [[[['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail6', 0], ['tail6', 0.8]], 0.4]] },
    corps: { lines: [
      [[['neck1', 0], ['neck2', 0], ['neck3', 0], ['head', 0]], 0.5],
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 0.95],
      ...['L', 'R'].map((s): [[string, number][], number] => [[[`foot_${s}1`, 0], [`foot_${s}2`, 0], [`foot_${s}`, 0], [`foot_${s}`, 0.9]], 0.35]),
    ] },
  }),
  breaks: {
    tête: { layer: 'crete', cry: 'CRÊTE BRISÉE !', falls: true, bone: 'head', sound: 'casse_cornes' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail4' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, queue: { name: 'queue', bones: ['tail2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    picorage: m.bite('picorage', 'Picorage frénétique', 'Il dresse le cou très haut et pique le sol trois fois, vite. Sors de côté au premier coup et ne reviens qu’après le troisième.', { r: 0.8, color: 0xffd23a, cues: [burst(flurry, 'pierre')] }),
    eperons: m.leap('eperons', 'Éperons sautés', 'Il se tasse et bondit, les deux ergots en avant. Son ombre se fige : sors-en, ou roule.', { color: 0xffb03a, discs: both(bones([['foot_L', 0], ['foot_L', 0.9]], 1.1), bones([['foot_R', 0], ['foot_R', 0.9]], 1.1), front(2.2, 2.1)),
      cues: [gouges([1940], ['foot_L', 'foot_R'])] }),
    souffle: m.breath('souffle', 'Souffle empoisonné', 'Il gonfle le poitrail, la tête sur le côté, puis balaie un jet de poison. Passe derrière le jet, ou contre ses pattes.', { flame: 'poison', reach: 12, cues: [cloud([1300, 2300], 0x8a5ac0, 110)] }),
    fouet: m.tail('fouet', 'Fouet de queue', 'Tu es derrière lui : il regarde par-dessus son épaule, puis sa queue fauche à ras du sol. Roule à travers, ou saute.', { blade: [['tail2', 0], ['tail6', 0.8]], r: 0.9, color: 0x7ee06a }),
    battement: m.gust('battement', 'Battement d’ergots', 'Trop près : il se dresse et bat des ailes comme un fou, puis les claque. Roule vers lui au dernier moment, sinon le vent te repousse.', { r: 4.2, color: 0xffe27a, cues: [{ from: 250, to: 1000, every: 120, draw: (fx, on) => {
      for (const s of ['L', 'R']) fx.bit('dust', bone(on, `wing_${s}3`, 0.6), [2 * (Math.random() - 0.5), -1, 2 * (Math.random() - 0.5)], 0.25, 700, 0xf0c83c);
    } }] }),
    rage: m.rage('Blessé, il chante : ce cri ne blesse pas, frappe ! Ensuite ses pauses raccourcissent et il enchaîne.'),
  },
};
