import { GRIFFON } from '../../../../shared/src/content/monstres/griffon.ts';
import { type Bete, bones, both, front, gouges, moves, zones } from './gestes.ts';

const m = moves(GRIFFON, { head: ['head', 1.7] });
export const griffon: Bete = {
  name: 'le Griffon',
  blurb: 'Aigle devant, lion derrière. Il frappe vite, s’envole, et sème la foudre d’un coup d’aile.',
  voice: { of: 'vouivre', rate: 1.3 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.7]], 0.5]], bare: 1.75 },
    ailes: { lines: ['L', 'R'].map((n) => [[[`wing_${n}2`, 0], [`wing_${n}3`, 0], [`wing_${n}3`, 1.4]], 0.45]) },
    corps: { lines: [
      [[['neck1', 0], ['neck2', 0], ['head', 0]], 0.6],
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 0.9],
      [[['tail1', 0], ['tail3', 0], ['tail4', 0.8]], 0.3],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.4]),
    ] },
  }),
  breaks: {
    tête: { layer: 'cornes', cry: 'BEC FENDU !', falls: true, bone: 'head' },
    ailes: { layer: 'ailes', cry: 'AILES DÉCHIRÉES !', falls: false, bone: 'chest' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, ailes: { name: 'ailes', bones: ['wing_L2', 'wing_R2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    bec: m.bite('bec', 'Double coup de bec', 'Le cou se dresse : deux coups de bec, vite. Roule sur le côté au premier, et punis après le second.', { r: 0.75 }),
    serres: m.slam('serres', 'Serres plongeantes', 'Il se cabre, ailes ouvertes, et abat ses deux serres devant lui. Passe sous son ventre ou écarte-toi.', { discs: both(bones([['hand_L', 0], ['hand_L', 0.6]], 1), bones([['hand_R', 0], ['hand_R', 0.6]], 1), front(3.4, 1.9)), color: 0xf0c060, cues: [gouges([1150], ['hand_L', 'hand_R'])] }),
    bourrasque: m.gust('bourrasque', 'Bourrasque', 'Trop près : il se cabre et bat des ailes. Roule vers lui au dernier moment, sinon le vent te repousse.', { r: 3.9 }),
    plongeon: m.leap('plongeon', 'Plongeon', 'Il s’envole et te suit. Quand il pique, son ombre se fige : sors-en, ou roule.', { wings: true, discs: both(bones([['hips', 0], ['chest', 0], ['head', 0]], 1.2), front(2.6, 2.3)) }),
    eclairs: m.spit('eclairs', 'Plumes de foudre', 'Ailes dressées, il lance trois éclairs, puis cinq. Glisse-toi entre deux, ou cours sous son bec.', { flame: 'foudre' }),
    rage: m.rage(),
  },
};
