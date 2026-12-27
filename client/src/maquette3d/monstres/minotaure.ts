import { MINOTAURE } from '../../../../shared/src/content/monstres/minotaure.ts';
import { type Bete, DUST, STONE, both, bones, front, gouges, moves, nothing, slash, zones } from './gestes.ts';
import { type Cue, bone, flat, heading } from '../signatures.ts';

const m = moves(MINOTAURE, { head: ['head', 1.35], feet: ['foot_L', 'foot_R'] });
// La hache : « fer_1 » part du pommeau, « fer_2 » du poing droit jusqu'aux fers, « fer_3 » jusqu'à la pointe.
const blade = bones([['fer_2', 0.9], ['fer_3', 0], ['fer_3', 0.8]], 0.75);
/** Il souffle par les naseaux. */
const snort = (from: number, to: number): Cue => ({ from, to, every: 200, draw: (fx, on) => {
  const [at, way] = [bone(on, 'head', 1.35), heading(on)];
  for (let i = 0; i < 6; i++) fx.bit('dust', at, [way.x * 3 + 2 * (Math.random() - 0.5), Math.random() - 1, way.z * 3 + 2 * (Math.random() - 0.5)], 0.28, 520, 0xe8e4dc);
} });
export const minotaure: Bete = {
  name: 'le Minotaure',
  blurb: 'Un bourreau qui te traque, voûté, sa hache raclant le sol. Il charge qui recule, et qui boit. Attire-le dans un mur.',
  voice: { of: 'behemoth', rate: 1.35 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.3]], 0.65]], bare: 1.7 },
    hache: { lines: [[[['fer_1', 0], ['fer_2', 0], ['fer_3', 0], ['fer_3', 0.7]], 0.55]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['chest', 0.7]], 1],
      ...['hand_L', 'hand_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.42]),
      ...['foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.45]], 0.4]),
    ] },
  }),
  breaks: {
    tête: { layer: 'cornes', cry: 'CORNES BRISÉES !', falls: true, bone: 'head', sound: 'casse_cornes' },
    hache: { layer: 'hache', cry: 'HACHE FENDUE !', falls: true, bone: 'hand_R', sound: 'casse_cornes' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, hache: { name: 'poings', bones: ['hand_R', 'hand_L'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    manche: m.claw('manche', 'Coup de manche', 'Il ramène son poing en arrière et pique du pommeau, droit devant lui. Pas de côté : d’autres coups peuvent suivre.', {
      blades: [[['fer_1', 0], ['fer_2', 0]]], r: 0.75, color: 0xe8c890,
    }),
    fauche: m.claw('fauche', 'Fauche', 'Il se tord, hache loin sur sa droite, puis fauche à plat. Roule à travers la lame, et garde de quoi rouler encore : elle peut revenir.', { blades: [[['fer_2', 0], ['fer_3', 0.8]]], r: 0.8, color: 0xff5a30 }),
    revers: m.claw('revers', 'Revers', 'Après la fauche, il remonte la lame et la ramène dans l’autre sens. Roule une seconde fois à travers.', { blades: [[['fer_2', 0], ['fer_3', 0.8]]], r: 0.8, color: 0xff8a50 }),
    hache: m.slam('hache', 'Hache du bourreau', 'Il se dresse, hache au ciel : elle va fendre le sol devant lui. Pas de côté, puis frappe tant qu’elle est plantée.', {
      discs: both(blade, front(3.9, 1)), color: 0xffa838, rocks: 40,
      cues: [slash([[1200, 1290]], ['fer_2', 0.4], ['fer_3', 0.8], 0xffa838, 160), gouges([1200], ['fer_3'])],
    }),
    retenue: m.slam('retenue', 'Hache retenue', 'Il lève sa hache comme pour frapper… puis se cambre encore et souffle : la lame rougeoie. Ne roule pas trop tôt, attends qu’elle descende.', {
      discs: both(blade, front(3.9, 1.1)), color: 0xff4a28, rocks: 50, sounds: [[1000, 'inspire']],
      cues: [snort(1080, 1700), slash([[1900, 1990]], ['fer_2', 0.4], ['fer_3', 0.8], 0xff4a28, 160), gouges([1900], ['fer_3']),
        { from: 1050, to: 1880, every: 45, draw: (fx, on) => fx.sparks(bone(on, 'fer_3', 0), 2, 4, 0.1, 0xff4a28) }],
    }),
    cornes: m.bite('cornes', 'Coup de cornes', 'Tu es sous son mufle : il plonge la tête, puis la relève d’un coup et te projette. Roule sur le côté, et guette son bond.', { r: 1, color: 0xf0e4c0, sounds: [[260, 'queue_arme']] }),
    ruade: m.claw('ruade', 'Ruade', 'Il regarde par-dessus son épaule, prend appui sur ses poings, et ses sabots partent en arrière. Ne reste pas dans son dos.', {
      blades: [[['foot_L', 0], ['foot_L', 0.45]]], color: 0xd8b070, discs: bones([['foot_L1', 0], ['foot_L', 0], ['foot_L', 0.45], ['foot_R', 0.45], ['foot_R', 0], ['foot_R1', 0]], 0.75),
    }),
    tournoiement: m.gust('tournoiement', 'Grand tour', 'Il arme sa hache loin en arrière, puis tourne sur lui-même. Roule à travers, ou sors du cercle.', {
      r: 3.9, color: 0xffe6b0, sounds: [[860, 'queue']], cues: [slash([[900, 1340]], ['fer_2', 0], ['fer_3', 0.8], 0xffe6b0, 60)],
    }),
    charge: m.charge('charge', 'Cornes basses', 'Il baisse les cornes et fonce sur qui est loin, ou sur qui boit. Roule sur le côté. Dos au mur, laisse-le venir : il s’y encastre.', {
      r: 1.2, color: 0xc0784a, cues: [snort(2350, 3900)],
    }),
    bond: m.leap('bond', 'Bond du fendeur', 'Il saute, hache levée, et te suit. Son ombre se fige : sors-en, le sol éclate devant lui.', { discs: both(blade, front(3.6, 2)), color: DUST }),
    gerbe: m.spit('gerbe', 'Gerbe de pierres', 'Il arme derrière lui, racle le sol et soulève trois rochers en éventail. Glisse-toi entre deux, ou roule à travers.', {
      flame: 'pierre', heats: [], sounds: [[560, 'queue_arme'], [980, 'ecrasement']], shakes: [1000],
      cues: [slash([[940, 1100]], ['fer_2', 0], ['fer_3', 0.8], 0xd8c8a8, 60), { from: 860, to: 1040, every: 30, draw: (fx, on) => {
        const [at, way] = [flat(bone(on, 'fer_3', 0)), heading(on)];
        fx.print('gouge', at, 0.7 * on.size, 1.1 * on.size, Math.atan2(way.x, way.z), 2400, 0x2b2522);
        fx.rocks(at, 7, { speed: 9, r: 0.25, color: STONE });
      } }],
    }),
    recul: { name: 'Recul', tell: 'Il se dégage d’un bond en arrière. Il ne recule que pour mieux charger : tiens-toi prêt à rouler.', clips: ['recul'], shakes: [], discs: nothing, sounds: [[180, 'envol']],
      cues: [{ at: [200, 560], draw: (fx, on) => fx.roll(flat(on.root.position), 0.8, 2 * on.size, 14, { r: 0.5, life: 700 }) }] },
    tourbillon: m.gust('tourbillon', 'Tourbillon du labyrinthe', 'Blessé, il tournoie trois fois en avançant sur toi. Éloigne-toi ou roule à travers chaque tour, puis fonce : la tête lui tourne.', {
      r: 3.9, color: 0xff7a40, sounds: [[1150, 'queue'], [1800, 'queue'], [2450, 'queue'], [3300, '~grogne']], cues: [slash([[1100, 2950]], ['fer_2', 0], ['fer_3', 0.8], 0xff7a40, 0)],
    }),
    coince: { name: 'Cornes dans le mur', tell: 'Sa charge a fini dans le mur : ses cornes y sont coincées. Frappe tant qu’il tire !', clips: ['coince'], shakes: [40], discs: nothing, sounds: [[0, 'poings'], [20, 'ecrasement'], [650, '~grogne'], [1650, '~grogne'], [2600, 'souffle']],
      cues: [{ at: [30], draw: (fx, on) => { const at = bone(on, 'head', 1.6); fx.rocks(flat(at), 44, { speed: 11, r: 0.3, spread: on.size, color: STONE }); fx.roll(flat(at), 0.6, 2.2 * on.size, 26, { r: 0.7, life: 1000 }); fx.ring(at, 0.5, 4 * on.size, 360, 0xffe2b0, { way: heading(on), wide: 0.15 }); } },
        ...[650, 1150, 1650, 2050, 2350].map((t): Cue => ({ at: [t + 130], draw: (fx, on) => fx.rocks(flat(bone(on, 'head', 1.6)), 6, { speed: 4, r: 0.18, color: STONE }) }))] },
    rage: m.rage(),
  },
};
