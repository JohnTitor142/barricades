import { MANTE } from '../../../../shared/src/content/monstres/mante.ts';
import { type Bete, around, bones, both, burst, front, impact, inTurn, moves, slash, under, zones } from './gestes.ts';

const legs = ['mid_L', 'mid_R', 'rear_L', 'rear_R'];
const m = moves(MANTE, { head: ['head', 1], feet: legs });
const faux = (s: string) => bones([[`scythe_${s}2`, 0.8], [`scythe_${s}`, 0], [`scythe_${s}`, 1.7], [`scythe_${s}`, 3.2]], 0.7);
const EDGE = 0xee82ff;
export const mante: Bete = {
  name: 'la Mante',
  blurb: 'Dressée, immobile, elle se balance. Puis ses deux faux violettes fauchent avant qu’on les voie venir.',
  voice: { of: 'insecte', rate: 1.1 },
  parts: zones({
    tête: { lines: [[[['neck2', 0], ['head', 0], ['head', 0.9]], 0.6]] },
    faux: { lines: ['L', 'R'].map((s) => [[[`scythe_${s}2`, 0], [`scythe_${s}`, 0], [`scythe_${s}`, 1.7], [`scythe_${s}`, 3.2]], 0.45]), bare: 1.2 },
    ailes: { lines: ['L', 'R'].map((s) => [[[`wing_${s}1`, 1], [`wing_${s}1`, 3.8]], 0.6]), bare: 1.15 },
    corps: { lines: [[[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 0.6], [[['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail3', 1]], 0.65], ...legs.map((n): [[string, number][], number] => [[[`${n}2`, 0.6], [n, 0], [n, 1.1]], 0.3])] },
  }),
  breaks: {
    faux: { layer: 'faux', cry: 'FAUX BRISÉES !', falls: true, bone: 'chest', sound: 'casse_cornes' },
    ailes: { layer: 'ailes', cry: 'ÉLYTRES DÉCHIRÉS !', falls: false, bone: 'chest', sound: 'casse_ailes' },
  },
  sores: { faux: { name: 'faux', bones: ['scythe_L', 'scythe_R'] }, ailes: { name: 'élytres', bones: ['wing_L1', 'wing_R1'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    fauchage: m.claw('fauchage', 'Fauchage croisé', 'La faux droite s’arme et fauche, puis la gauche croise. Deux temps : une roulade pour chacun.', { blades: [[['scythe_R', 0], ['scythe_R', 3.2]], [['scythe_L', 0], ['scythe_L', 3.2]]], discs: inTurn([1250, both(faux('R'), front(4.5, 1.6, -1.2))], [Infinity, both(faux('L'), front(4.5, 1.6, 1.2))]), r: 0.8, color: EDGE }),
    guillotine: m.slam('guillotine', 'Guillotine', 'Les deux faux montent droit au ciel, les ailes vibrent. Quand elles tombent, sois sur le côté.', { discs: both(faux('L'), faux('R'), front(5, 1.9)), color: EDGE, rocks: 32, flame: 'dragon', cues: [slash([[1350, 1450]], ['scythe_L', 0.5], ['scythe_L', 3.2], EDGE, 160), slash([[1350, 1450]], ['scythe_R', 0.5], ['scythe_R', 3.2], EDGE, 160)] }),
    bond: m.leap('bond', 'Bond ailé', 'Elle s’envole et fond sur ton ombre, puis enchaîne une taille. Sors du cercle, garde une roulade.', { wings: true, discs: inTurn([2500, both(front(0, 2.2), under('scythe_L', 1.4, 2.4), under('scythe_R', 1.4, 2.4))], [Infinity, both(faux('R'), front(4, 2.4))]), color: 0xc89bff, shakes: [2300, 3000], cues: [slash([[3000, 3130]], ['scythe_R', 0], ['scythe_R', 3.2], 0xffffff, 160), impact([3060], { color: EDGE, rocks: 16 })], sounds: [[2650, 'queue_arme'], [3000, 'queue', 1.25]] }),
    onde: m.spit('onde', 'Ondes tranchantes', 'Elle arme une faux et lance son tranchant au loin : une, une autre, puis cinq. Passe entre les éclats.', { flame: 'dragon', cues: [slash([[950, 1060]], ['scythe_R', 0.5], ['scythe_R', 3.2], EDGE), slash([[1550, 1660]], ['scythe_L', 0.5], ['scythe_L', 3.2], EDGE), slash([[2300, 2410]], ['scythe_L', 0.5], ['scythe_L', 3.2], EDGE), slash([[2300, 2410]], ['scythe_R', 0.5], ['scythe_R', 3.2], EDGE)] }),
    tourbillon: m.gust('tourbillon', 'Tourbillon de faux', 'Tu es sur son flanc : elle tourne, faux tendues. Roule à travers, ou sors du cercle violet.', { discs: around(5.6), color: 0xb46cff, sounds: [[1100, 'queue', 1.4]], cues: [slash([[1150, 1600]], ['scythe_L', 0.5], ['scythe_L', 3.2], EDGE), slash([[1150, 1600]], ['scythe_R', 0.5], ['scythe_R', 3.2], EDGE), burst([1300], 'dragon')] }),
    rage: m.rage('Blessée, elle stridule : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', EDGE),
  },
};
