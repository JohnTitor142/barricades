import { STRIGE } from '../../../../shared/src/content/monstres/strige.ts';
import { type Bete, around, bones, both, burst, cloud, front, gouges, moves, slash, waves, zones } from './gestes.ts';

const m = moves(STRIGE, { head: ['head', 1.45], feet: ['foot_L', 'foot_R'] });
const wing = (s: string, r: number) => bones([[`wing_${s}1`, 0], [`wing_${s}2`, 0], [`wing_${s}3`, 0], [`wing_${s}3`, 1.4]], r);
export const strige: Bete = {
  name: 'la Strige',
  blurb: 'Une chouette géante à la tête qui se retourne. Elle referme sa cape de nuit, hulule à endormir et fond du ciel.',
  voice: { of: 'oiseau', rate: 0.8 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.2]], 1]], bare: 1.75 },
    ailes: { lines: ['L', 'R'].map((s) => [[[`wing_${s}1`, 0.6], [`wing_${s}2`, 0], [`wing_${s}3`, 0], [`wing_${s}3`, 1.2]], 0.55]) },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0.6]], 1.2],
      ...['foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.5]], 0.45]),
    ] },
  }),
  breaks: {
    tête: { layer: 'aigrettes', cry: 'AIGRETTES BRISÉES !', falls: true, bone: 'head', sound: 'casse_cornes' },
    ailes: { layer: 'ailes', cry: 'CAPE DÉCHIRÉE !', falls: false, bone: 'chest' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, ailes: { name: 'ailes', bones: ['wing_L2', 'wing_R2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    cape: m.slam('cape', 'Cape refermée', 'Elle ouvre grand ses ailes, puis les claque devant elle. Recule, roule à travers, ou passe dans son dos.', {
      discs: both(wing('L', 0.9), wing('R', 0.9), front(3, 2)), color: 0x9a86e8,
      cues: [slash(STRIGE.sheet.attacks[0].active, ['wing_L2', 0], ['wing_L3', 1.6], 0x9a86e8, 200), slash(STRIGE.sheet.attacks[0].active, ['wing_R2', 0], ['wing_R3', 1.6], 0x9a86e8, 200)],
    }),
    serres: m.slam('serres', 'Coups de serres', 'Elle lève une patte, puis l’autre, et les lance devant elle. Deux coups : roule de côté au premier, reste au large pour le second.', {
      discs: (root, s, ms, broken) => both(bones([[ms < 1400 ? 'foot_L' : 'foot_R', -0.3], [ms < 1400 ? 'foot_L' : 'foot_R', 0.8]], 0.95), front(3.1, 1.5, ms < 1400 ? 0.6 : -0.6))(root, s, ms, broken), color: 0xe8b848,
      cues: [gouges([1000], ['foot_L']), gouges([1700], ['foot_R'])],
    }),
    hululement: m.stomp('hululement', 'Hululement du sommeil', 'Elle se gonfle et penche la tête d’un côté, puis de l’autre : son chant frappe tout autour. Roule au moment où elle ouvre le bec, ou sors du cercle.', {
      r: 4, color: 0xa9bcff, cues: [burst([1500], 'sommeil'), cloud([1500, 2100], 0xa9bcff, 90), waves([1650, 1850], 0xdfe8ff, 2)],
    }),
    plumes: m.spit('plumes', 'Plumes de nuit', 'La cape se serre, puis s’ouvre : trois traits, puis cinq. Glisse entre deux.', { flame: 'dragon' }),
    pique: m.leap('pique', 'Piqué nocturne', 'Elle monte et te suit. Quand son ombre se fige, elle fond serres en avant : sors-en, ou roule.', { wings: true, discs: both(around(1.6), front(2.6, 1.9)), color: 0xe8b848, cues: [gouges([2800], ['foot_L', 'foot_R'])] }),
    rage: m.rage('Blessée, elle hulule de rage : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', 0xffc233),
  },
};
