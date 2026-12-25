import { ASTRE } from '../../../../shared/src/content/monstres/astre.ts';
import { type Bete, bones, both, burst, front, moves, zones } from './gestes.ts';

const m = moves(ASTRE, { head: ['head', 1.25] });
export const astre: Bete = {
  name: 'la Bête céleste',
  blurb: 'Un cerf de nuit, des étoiles dans le pelage. Ses bois fauchent, ses sabots brisent le sol, et le ciel lui obéit.',
  voice: { of: 'spectre', rate: 0.8 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.25]], 0.6]], factor: 1.6, bare: 1.85 },
    pattes: { lines: ['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n) => [[[`${n}2`, 0], [n, 0], [n, 0.4]], 0.42]) },
    corps: { lines: [[[['neck1', 0], ['neck2', 0], ['head', 0]], 0.5], [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 0.95], ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0]], 0.42])] },
  }),
  breaks: {
    tête: { layer: 'bois', cry: 'CROISSANT BRISÉ !', falls: true, bone: 'head' },
    pattes: { layer: 'sabots', cry: 'SABOTS BRISÉS !', falls: false, bone: 'hand_L' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, pattes: { name: 'pattes', bones: ['hand_L', 'hand_R'] }, corps: { name: 'corps', bones: ['spine'] } },
  looks: {
    bois: m.claw('bois', 'Croissant fauchant', 'Il couche ses bois sur un côté et fauche au ras du sol, puis revient. Roule vers lui, deux fois.', { blades: [[['head', 0.2], ['head', 1.4]]], discs: both(bones([['neck2', 0], ['head', 0], ['head', 1.3]], 1.25)), color: 0xe8d8ff }),
    sabots: m.slam('sabots', 'Sabots d’étoile', 'Cabré très haut, il écrase le sol : une étoile s’ouvre tout autour. Roule quand il retombe.', { discs: front(1.4, 3.4), color: 0xc65bff, cues: [burst([1200], 'dragon')] }),
    comete: m.charge('comete', 'Comète', 'Bois baissés, il gratte le sol puis traverse l’arène. Roule sur le côté au dernier moment.', { color: 0xe8d8ff }),
    eclipse: m.leap('eclipse', 'Éclipse', 'Il s’élève en tournant et disparaît au-dessus de toi. Quand son ombre se fige, sors-en.', { discs: front(0, 3.4), color: 0xc65bff }),
    rayon: m.breath('rayon', 'Rayon d’astre', 'Il baisse la tête d’un côté et balaie d’un rayon violet. Passe sous son cou, ou cours dans le même sens.', { flame: 'dragon', reach: 11 }),
    constellation: m.spit('constellation', 'Constellation', 'Cabré, il appelle les étoiles : elles tombent autour de chacun. Cours, et regarde le sol.', { flame: 'dragon', sky: true }),
    rage: m.rage('Blessée, elle hurle : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', 0xc65bff),
  },
};
