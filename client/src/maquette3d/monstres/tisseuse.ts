import { TISSEUSE } from '../../../../shared/src/content/monstres/tisseuse.ts';
import { type Bete, around, bones, both, burst, front, inTurn, moves, slash, under, zones } from './gestes.ts';

const legs = [1, 2, 3, 4].flatMap((i) => ['L', 'R'].map((s) => `leg${i}_${s}`));
const m = moves(TISSEUSE, { head: ['head', 1.2], feet: ['leg1_L', 'leg1_R', 'leg3_L', 'leg3_R'] });
const lance = (s: string) => both(bones([[`leg1_${s}2`, 0.6], [`leg1_${s}`, 0], [`leg1_${s}`, 2.2]], 0.75), under(`leg1_${s}`, 1.1, 2));
export const tisseuse: Bete = {
  name: 'la Tisseuse',
  blurb: 'Blanche et or, haute sur ses huit pattes. Elle plante ses lances, crache sa soie et tombe du plafond du ciel.',
  voice: { of: 'insecte', rate: 1.3 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.1]], 0.6], [[['jaw', 0], ['jaw', 0.9]], 0.35]] },
    abdomen: { lines: [[[['tail1', 0.8], ['tail2', 0], ['tail3', 0], ['tail3', 1.5]], 1.25]], bare: 1.25 },
    corps: { lines: [[[['hips', 0], ['spine', 0], ['chest', 0]], 0.8], ...legs.map((n): [[string, number][], number] => [[[`${n}2`, 0.8], [n, 0], [n, 2.2]], 0.3])] },
  }),
  breaks: {
    tête: { layer: 'crochets', cry: 'CROCHETS BRISÉS !', falls: true, bone: 'jaw', sound: 'casse_cornes' },
    abdomen: { layer: 'abdomen', cry: 'ABDOMEN DÉCHIRÉ !', falls: true, bone: 'tail2', sound: 'casse_ailes' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, abdomen: { name: 'abdomen', bones: ['tail2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    lances: m.slam('lances', 'Lances jumelles', 'Elle dresse ses deux pattes avant, puis plante la droite et aussitôt la gauche. Roule de côté, deux fois.', { discs: inTurn([1180, lance('R')], [Infinity, lance('L')]), color: 0xffd24a, rocks: 14, cues: [slash([[1050, 1170]], ['leg1_R', 0], ['leg1_R', 2.3], 0xfff0b0), slash([[1800, 1920]], ['leg1_L', 0], ['leg1_L', 2.3], 0xfff0b0)] }),
    crochets: m.bite('crochets', 'Crochets venimeux', 'Elle lève les pattes et se ramasse, puis se jette en avant, crochets ouverts. Un pas de côté et elle te manque.', { r: 1, color: 0x9ada3a, cues: [burst([950], 'poison')] }),
    masse: m.slam('masse', 'Volte-face', 'Elle te tourne le dos, dresse son abdomen puis l’écrase sur toi. Roule de côté au sommet : ensuite, frappe.', { discs: both(bones([['tail2', 0], ['tail3', 0], ['tail3', 1.5]], 1.35), front(6.2, 1.9)), color: 0xe8e2d0, rocks: 30 }),
    toupie: m.gust('toupie', 'Toupie de fil', 'Tu es sur son flanc : elle tournoie en déroulant sa soie. Roule à travers, ou sors du cercle.', { discs: around(4.8), color: 0xffffff, sounds: [[1050, 'queue']] }),
    soie: m.spit('soie', 'Crachat de soie', 'Elle se cabre et projette sa soie : trois pelotes, puis cinq. Glisse-toi entre deux.', { flame: 'soie' }),
    bond: m.leap('bond', 'Chute de la Tisseuse', 'Elle bondit très haut. Son ombre se fige : sors-en avant qu’elle retombe.', { discs: around(3.6), color: 0xffe7a0 }),
    rage: m.rage('Blessée, elle crisse : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', 0xff2a50),
  },
};
