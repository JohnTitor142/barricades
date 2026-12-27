import { COCATRIX } from '../../../../shared/src/content/monstres/cocatrix.ts';
import { type Bete, STONE, bones, both, burst, cloud, front, gouges, moves, nothing, slash, zones } from './gestes.ts';
import { type Cue, bone, flat, heading } from '../signatures.ts';
import type { Look } from '../foes.ts';

const m = moves(COCATRIX, { head: ['head', 1.9], feet: ['foot_L', 'foot_R'] });
const flurry = m.of('picorage').active.map(([from]) => from);
/** Des plumes qui volent. */
const feathers = (from: number, to: number, every = 120): Cue => ({ from, to, every, draw: (fx, on) => {
  for (const s of ['L', 'R']) fx.bit('dust', bone(on, `wing_${s}3`, 0.6), [2 * (Math.random() - 0.5), -1, 2 * (Math.random() - 0.5)], 0.25, 700, 0xf0c83c);
} });
/** Queue tranchée : seul le moignon frappe encore. */
const whip: Look['discs'] = (root, s, ms, broken) => bones(broken('queue') ? [['tail1', 0], ['tail3', 0.5]] : [['tail2', 0], ['tail6', 0.8]], 0.9)(root, s, ms, broken);
const spurs = both(bones([['foot_L', 0], ['foot_L', 0.9]], 1.1), bones([['foot_R', 0], ['foot_R', 0.9]], 1.1), front(2.2, 2.1));
export const cocatrix: Bete = {
  name: 'le Cocatrix',
  blurb: 'Un coq de combat géant, à queue de serpent. Il tourne autour de toi, feinte et pique. Son souffle empoisonne le sol ; son bec s’y plante quand il te manque.',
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
    bec: m.bite('bec', 'Coup de bec', 'Il ramène le cou en S et pique aussitôt. Roule, puis frappe la tête ; il aime se replacer d’un pas de côté.', { r: 0.7, color: 0xffd23a }),
    retenu: m.bite('retenu', 'Bec retenu', 'Le même départ que son coup de bec… puis il se dresse, penche la tête et te toise. Ne roule pas : attends que le bec parte.', { r: 0.75, color: 0xff6a3a, sounds: [[760, '~grogne']], cues: [feathers(780, 1300, 160)] }),
    picorage: m.bite('picorage', 'Picorage', 'Il avance en piquant le sol trois fois. Sors de côté. S’il ne touche personne à la fin, son bec reste planté : à toi !', { r: 0.8, color: 0xffd23a, cues: [burst(flurry, 'pierre')] }),
    plante: { name: 'Bec planté', tell: 'Il t’a manqué, et son bec est coincé dans le sol. Frappe la tête tant qu’il tire !', clips: ['plante'], shakes: [20], discs: nothing, sounds: [[0, 'poings'], [250, '~grogne'], [1130, '~grogne'], [1880, 'roulade']],
      cues: [{ at: [20], draw: (fx, on) => { const at = flat(bone(on, 'head', 1.7)); fx.print('crack', at, 2.4, 2.4, Math.random() * 6, 3000, 0x1f1a18); fx.ring({ ...at, y: 0.2 }, 0.4, 2.6 * on.size, 340, 0xffe27a, { wide: 0.14 }); } }, feathers(260, 1750, 110),
        ...[250, 700, 1130, 1520, 1880].map((t): Cue => ({ at: [t + 110], draw: (fx, on) => fx.rocks(flat(bone(on, 'head', 1.6)), t > 1800 ? 26 : 6, { speed: t > 1800 ? 9 : 4, r: 0.2, color: STONE }) }))] },
    ergot: m.claw('ergot', 'Coup d’ergot', 'Il se tasse, se renverse et lance une patte droit devant lui. Roule à travers, ou recule.', { blades: [[['foot_R', 0], ['foot_R', 0.9]]], r: 0.8, color: 0xffb03a, discs: both(bones([['foot_R1', 0], ['foot_R', 0], ['foot_R', 0.9]], 0.8), front(2.6, 1.1)) }),
    aile: m.claw('aile', 'Gifle d’ailes', 'Tu restes sur son flanc : il se tapit, ailes au ciel, et gifle le sol des deux côtés. Passe devant lui, ou roule à travers.', { blades: [[['wing_L3', 0], ['wing_L3', 0.7]]], r: 0.8, color: 0x7ee06a,
      discs: both(bones([['wing_L1', 0], ['wing_L2', 0], ['wing_L3', 0.7]], 0.95), bones([['wing_R1', 0], ['wing_R2', 0], ['wing_R3', 0.7]], 0.95)), cues: [slash([[800, 920]], ['wing_R3', 0], ['wing_R3', 0.7], 0x7ee06a), feathers(300, 1000, 90)] }),
    pas: { name: 'Pas de côté', tell: 'Il saute sur ton flanc sans te quitter des yeux. Un coup suit presque toujours : tiens-toi prêt.', clips: ['pas'], shakes: [], discs: nothing, sounds: [[150, 'aile']],
      cues: [{ at: [170, 540], draw: (fx, on) => { fx.roll(flat(on.root.position), 0.6, 1.4 * on.size, 12, { r: 0.4, life: 600 }); } }, feathers(180, 520, 70)] },
    eperons: m.leap('eperons', 'Éperons sautés', 'Il se tasse et bondit, les deux ergots en avant. Son ombre se fige : sors-en, ou roule.', { color: 0xffb03a, discs: spurs, cues: [gouges([1940], ['foot_L', 'foot_R'])] }),
    souffle: m.breath('souffle', 'Souffle empoisonné', 'Il gonfle le poitrail, la tête sur le côté, puis balaie un jet de poison. Passe derrière le jet, ou contre ses pattes. Il laisse des nappes au sol : n’y reste pas.', { flame: 'poison', reach: 12, cues: [cloud([1300, 2300], 0x8a5ac0, 110)] }),
    fouet: m.tail('fouet', 'Volte-fouet', 'Il tourne le dos d’un bond : sa queue arrive à ras du sol. Roule à travers, ou saute par-dessus.', { blade: [['tail2', 0], ['tail6', 0.8]], color: 0x7ee06a, discs: whip }),
    battement: m.gust('battement', 'Battement d’ergots', 'Il se dresse, bat des ailes comme un fou, puis les claque. Roule vers lui au dernier moment, sinon le vent te repousse… et il te retombe dessus.', { r: 4.2, color: 0xffe27a, cues: [feathers(250, 1000)] }),
    course: m.charge('course', 'Course folle', 'Il se dresse, tend le cou et court sur toi en battant des ailes. Écarte-toi de côté ; sa queue peut suivre.', { r: 0.95, color: 0xc8b070, cues: [feathers(1100, 2200, 60)] }),
    danse: m.claw('danse', 'Danse des ergots', 'Blessé, il bondit trois fois de suite sur toi, ergots en avant. Une roulade pour chaque bond, puis il est à bout de souffle.', { blades: [[['foot_L', 0], ['foot_L', 0.9]]], color: 0xff7a40, discs: spurs,
      sounds: [[850, 'envol'], [1650, 'envol'], [2450, 'envol'], [3300, 'souffle']], cues: [gouges([1230, 2030, 2830], ['foot_L', 'foot_R']), feathers(850, 2900, 80), ...[1210, 2010, 2810].map((t): Cue => ({ at: [t], draw: (fx, on) => {
        const [at, way] = [flat(on.root.position), heading(on)];
        fx.roll({ x: at.x + way.x * 2.4 * on.size, z: at.z + way.z * 2.4 * on.size }, 0.8, 2.2 * on.size, 16, { r: 0.45, life: 700 });
      } }))] }),
    rage: m.rage('Blessé, il chante : ce cri ne blesse pas, frappe ! Ensuite ses pauses raccourcissent et il enchaîne.'),
  },
};
