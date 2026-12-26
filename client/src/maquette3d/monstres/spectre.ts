import { SPECTRE } from '../../../../shared/src/content/monstres/spectre.ts';
import { type Bete, around, bones, both, burst, front, moves, slash, under, wind, zones } from './gestes.ts';

const m = moves(SPECTRE, { head: ['head', 1.0], feet: ['hips'] });
/** La faux : de la main jusqu'à la pointe. */
const blade = bones([['arm_R', 0.6], ['arm_R', 2.2], ['arm_R', 4.4]], 0.85);
const [estocFrom, estocTo] = SPECTRE.sheet.attacks[2].active[0];
export const spectre: Bete = {
  name: 'le Spectre',
  blurb: 'Une armure de roi, vide, qui flotte. Sa faux de givre fauche large, il passe sous le sol et fait tomber la glace.',
  voice: { of: 'spectre', rate: 0.8 },
  parts: zones({
    tête: { lines: [[[['head', -0.1], ['head', 0.7]], 0.75]], bare: 1.75 },
    faux: { lines: [[[['arm_R', 0], ['arm_R', 2.2], ['arm_R', 3.8]], 0.45]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 1.05],
      [[['hips', -1.4], ['hips', 0]], 0.55], // la flamme et les lames qui pendent sous sa taille : tout ce que l'épée atteint quand il se tient droit
      [[['arm_L1', 0], ['arm_L2', 0], ['arm_L', 0], ['arm_L', 0.6]], 0.45],
      [[['arm_R1', 0], ['arm_R2', 0], ['arm_R', 0]], 0.45],
    ] },
  }),
  breaks: {
    tête: { layer: 'couronne', cry: 'COURONNE BRISÉE !', falls: true, bone: 'head', sound: 'casse_cornes' },
    faux: { layer: 'faux', cry: 'FAUX BRISÉE !', falls: true, bone: 'arm_R', sound: 'casse_queue' },
  },
  sores: { tête: { name: 'heaume', bones: ['head'] }, faux: { name: 'faux', bones: ['arm_R'] }, corps: { name: 'armure', bones: ['chest'] } },
  looks: {
    fauche: m.claw('fauche', 'Fauche glissée', 'La faux part sur sa gauche, puis balaie tout le devant pendant qu’il glisse. Roule à travers la lame, ou passe dans son dos.', {
      blades: [[['arm_R', 0.6], ['arm_R', 4.4]]], discs: both(blade, front(2.6, 1.6)), color: 0xa9e2f5,
    }),
    givre: m.stomp('givre', 'Onde de givre', 'Il lève sa hampe et la plante, deux fois : le givre éclate tout autour. Deux roulades, ou sors du cercle.', { r: 3.9, color: 0x74bfe0, cues: [burst([1350, 2150], 'glace')] }),
    estoc: m.charge('estoc', 'Estoc spectral', 'Il couche sa faux comme une lance et recule : puis il fonce droit devant. Écarte-toi de côté.', {
      r: 1, color: 0x8fd4f4, discs: both(bones([['hips', 0], ['chest', 0]], 1.25), bones([['arm_R', 0], ['arm_R', 4.4]], 0.75)),
      cues: [slash([[estocFrom, estocTo]], ['arm_R', 2.5], ['arm_R', 4.6], 0xdff6ff), { from: estocFrom, to: estocTo, every: 50, draw: (fx, on) => fx.blast(under('chest', 0.7)(on.root, on.size, 0, on.broken)[0], 0.5 * on.size, false, 'glace') }],
    }),
    linceul: m.dig('linceul', 'Linceul', 'Il se vide dans le sol et file dessous. La terre tremble là où il va jaillir, dans ton dos : sors du cercle.', { r: 2.6, color: 0x4fb0ff, flame: 'glace', discs: around(2.6), cues: [wind([2750], 0xdff6ff)] }),
    stalactites: m.spit('stalactites', 'Pluie de stalactites', 'Faux au ciel : la glace tombe là où tu étais, trois fois. Ne t’arrête pas.', { flame: 'glace', sky: true }),
    rage: m.rage('Fendu, il hurle : ce cri ne blesse pas, frappe ! Ensuite il enchaîne.', 0x4fb0ff),
  },
};
