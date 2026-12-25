import { CRAPAUD } from '../../../../shared/src/content/monstres/crapaud.ts';
import { type Bete, around, bones, both, burst, cloud, fangs, front, impact, moves, waves, zones } from './gestes.ts';

const m = moves(CRAPAUD, { head: ['head', 1.9], feet: ['hand_L', 'hand_R'] });
const TONGUE: [string, number][] = [['tongue_1', 0], ['tongue_2', 0], ['tongue_3', 0], ['tongue_4', 0], ['tongue_5', 0], ['tongue_6', 0], ['tongue_6', 0.45]];
const PINK = 0xff6f9a, VENOM = 0xb45ae6;

export const crapaud: Bete = {
  name: 'le Crapaud',
  blurb: 'Une montagne ronde à la gueule sans fin. Sa langue porte loin, son ventre écrase, et il enfle avant d’empoisonner l’air.',
  voice: { of: 'behemoth', rate: 1.5 },
  parts: zones({
    tête: { lines: [[[['head', 0.2], ['head', 1.7]], 1.1]], bare: 1.75 },
    dos: { lines: [[[['hips', 0], ['puffT_1', 0], ['chest', 0]], 1.1]], factor: 1.2, bare: 1.5 },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['head', 0]], 1.5],
      [[['jaw', 0.6], ['jaw', 1.9]], 0.9],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.5]),
    ] },
  }),
  breaks: {
    tête: { layer: 'couronne', cry: 'COURONNE ARRACHÉE !', falls: true, bone: 'head', sound: 'casse_cornes' },
    dos: { layer: 'pustules', cry: 'PUSTULES CREVÉES !', falls: false, bone: 'chest', sound: 'casse_ailes' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, dos: { name: 'dos', bones: ['spine'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    gobe: m.slam('gobe', 'Grande goulée', 'Il rejette la tête, gueule béante, puis plonge pour avaler devant lui. Sors sur le côté.', {
      discs: both(bones([['head', 0.2], ['head', 1.8]], 1.35), front(3.6, 1.5)), color: 0xff9ab0, sounds: [[600, 'gueule'], [980, 'croc']], cues: [fangs([1000], ['head', 1.8], 0xfff0cc)],
    }),
    langue: m.slam('langue', 'Coup de langue', 'Sa gorge gonfle : la langue va claquer très loin, tout droit. Un pas de côté, puis frappe-la.', {
      discs: bones(TONGUE, 0.55), color: PINK, sounds: [[150, 'inspire'], [1140, 'queue', 1.5]], shakes: [1150],
      cues: [{ from: 1120, to: 1320, every: 20, draw: (fx, on) => { const d = on.discs().at(-1)!; fx.sparks({ x: d.x, y: 0.6, z: d.z }, 4, 10, 0.12, PINK); } }],
    }),
    gonfle: m.aura('gonfle', 'Nuage de venin', 'Il enfle comme une outre et tremble : roule à travers le nuage quand il se vide, ou pars très loin.', {
      r: 4.2, color: VENOM, discs: around(4.2), sounds: [[900, 'inspire']], shakes: [1600],
      cues: [cloud([1620, 2500], 0x8fd04a, 70), burst([1600], 'poison'), waves([1600], VENOM)],
    }),
    plat: m.leap('plat', 'Plat ventre', 'Il bondit très haut et te suit. Son ombre se fige : sors de dessous avant qu’il s’aplatisse.', {
      color: 0xd8f07a, discs: both(bones([['hips', 0], ['chest', 0], ['head', 1.2]], 1.8), front(0, 2.6)), cues: [waves([2800], 0xd8f07a), impact([2800], { color: 0xd8f07a, rocks: 20 })],
    }),
    crachat: m.spit('crachat', 'Crachats de venin', 'La poche de sa gorge se remplit : trois boules de venin, puis quatre. Passe entre elles.', { flame: 'poison' }),
    rage: m.rage(),
  },
};
